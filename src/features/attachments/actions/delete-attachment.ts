"use server"

import * as Sentry from "@sentry/nextjs";
import {revalidatePath} from "next/cache";
import {fromErrorToActionState, toActionState} from "@/components/form/utils/to-action-state";
import { getPermissions } from "@/features/auth/permissions";
import {getAuthOrRedirect} from "@/features/auth/queries/get-auth-or-redirect";
import {inngest} from "@/lib/inngest";
import { trackAttachmentDeleted } from "@/lib/posthog/events/attachments";
import {prisma} from "@/lib/prisma";
import { captureSentryError } from "@/lib/sentry/capture-error";
import { deleteFileByBlobUrl } from "@/lib/storage";
import * as attachmentData from "../data";
import * as attachmentSubjectDTO from "../dto/attachment-subject-dto";
import { getAttachmentPath } from "../utils/attachment-helper";

export const deleteAttachment = async (id: string) => {
    const {user} = await getAuthOrRedirect();

    Sentry.addBreadcrumb({
        category: "attachment.action",
        message: "Deleting attachment",
        level: "info",
        data: { userId: user.id, attachmentId: id },
    });

    const attachment = await attachmentData.getAttachment({
        id,
        options: {
            includeTicket: true,
            includeComment: true,
            includeCommentWithTicket: true
        }
    });

    const subject = attachmentSubjectDTO.fromAttachment(attachment);

    if (!subject || !attachment) {
        return toActionState("ERROR", "Attachment not found");
    }

    // Use unified permission system - owner of parent entity OR admin can delete
    const permissions = await getPermissions({
        userId: user.id,
        organizationId: subject.organizationId,
        resource: {
            type: "attachment",
            id: attachment.id as string,
            userId: subject.userId, // Owner of parent entity (ticket/comment)
        },
    });

    if (!permissions.canDeleteAttachment) {
        return toActionState("ERROR", "Not authorized to delete this attachment");
    }

    try {
        // Delete blob only when a blob URL exists.
        // For legacy S3 objects, skip remote deletion (no longer supported) and just remove DB record.
        if (attachment.blobUrl) {
            await deleteFileByBlobUrl(attachment.blobUrl);
        }

        // Delete database record
        await prisma.attachment.delete({
            where: {
                id,
            },
        });

        

        await inngest.send({
            name: "app/attachment.deleted",
            data: {
                organizationId: subject.organizationId,
                entityId: subject.entityId,
                entity: attachment.entity,
                fileName: attachment.name,
                attachmentId: attachment.id,
                thumbnailUrl: attachment.thumbnailUrl || undefined,
                blobUrl: attachment.blobUrl || undefined,
            }
        })

                // Track attachment deletion
                try {
                    await trackAttachmentDeleted(user.id, subject.organizationId, {
                        attachmentId: attachment.id,
                        entity: attachment.entity,
                        entityId: subject.entityId,
                        ticketId: subject.ticketId,
                        commentId: subject.commentId ?? undefined,
                        fileName: attachment.name,
                    });
                } catch (posthogError) {
                    if (process.env.NODE_ENV === "development") {
                        console.error('[PostHog] Failed to track attachment event:', posthogError);
                    }
                    captureSentryError(posthogError, {
                        userId: user.id,
                        organizationId: subject.organizationId,
                        action: "track-attachment-deleted",
                        level: "warning",
                        tags: { analytics: "posthog" },
                    });
                }

    } catch (error) {
        captureSentryError(error, {
            userId: user.id,
            organizationId: subject.organizationId,
            action: "delete-attachment",
            level: "error",
        });
        return fromErrorToActionState(error);
    }

    // Revalidate the appropriate path based on entity type
    const path = getAttachmentPath(attachment.entity, subject);

    if (path) {
        revalidatePath(path);
    }

    return toActionState("SUCCESS", "Attachment deleted");
}