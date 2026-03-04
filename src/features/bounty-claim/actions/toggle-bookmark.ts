"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  type ActionState,
  fromErrorToActionState,
  toActionState,
} from "@/components/form/utils/to-action-state";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { prisma } from "@/lib/prisma";
import { marketplacePath } from "@/paths";

const toggleBookmarkSchema = z.object({
  ticketId: z.string().min(1),
  notes: z.string().max(500).optional(),
});

/**
 * Toggle bookmark status for a bounty ticket.
 * If already bookmarked, removes the bookmark.
 * If not bookmarked, creates a new bookmark.
 */
export const toggleBookmark = async (
  _actionState: ActionState,
  formData: FormData
): Promise<ActionState> => {
  const { user } = await getAuthOrRedirect();

  try {
    // Get hunter profile
    const hunterProfile = await prisma.hunterProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    if (!hunterProfile) {
      return toActionState(
        "ERROR",
        "You need to set up your hunter profile first"
      );
    }

    const data = toggleBookmarkSchema.parse({
      ticketId: formData.get("ticketId"),
      notes: formData.get("notes") || undefined,
    });

    // Check if ticket exists and is public
    const ticket = await prisma.ticket.findUnique({
      where: { id: data.ticketId },
      select: { id: true, isPublic: true },
    });

    if (!ticket) {
      return toActionState("ERROR", "Bounty not found");
    }

    if (!ticket.isPublic) {
      return toActionState("ERROR", "This bounty is not publicly available");
    }

    // Check existing bookmark
    const existingBookmark = await prisma.bountyBookmark.findUnique({
      where: {
        hunterProfileId_ticketId: {
          hunterProfileId: hunterProfile.id,
          ticketId: data.ticketId,
        },
      },
    });

    if (existingBookmark) {
      // Remove bookmark
      await prisma.bountyBookmark.delete({
        where: { id: existingBookmark.id },
      });

      revalidatePath(marketplacePath());
      return toActionState("SUCCESS", "Bookmark removed");
    } else {
      // Create bookmark
      await prisma.bountyBookmark.create({
        data: {
          hunterProfileId: hunterProfile.id,
          ticketId: data.ticketId,
          notes: data.notes,
        },
      });

      revalidatePath(marketplacePath());
      return toActionState("SUCCESS", "Bounty saved to bookmarks");
    }
  } catch (error) {
    return fromErrorToActionState(error, formData);
  }
};

/**
 * Update notes on an existing bookmark
 */
export const updateBookmarkNotes = async (
  _actionState: ActionState,
  formData: FormData
): Promise<ActionState> => {
  const { user } = await getAuthOrRedirect();

  try {
    const hunterProfile = await prisma.hunterProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    if (!hunterProfile) {
      return toActionState("ERROR", "Hunter profile not found");
    }

    const bookmarkId = formData.get("bookmarkId");
    const notes = formData.get("notes");

    if (!bookmarkId || typeof bookmarkId !== "string") {
      return toActionState("ERROR", "Bookmark ID is required");
    }

    // Verify bookmark belongs to this hunter
    const bookmark = await prisma.bountyBookmark.findUnique({
      where: { id: bookmarkId },
      select: { hunterProfileId: true },
    });

    if (!bookmark) {
      return toActionState("ERROR", "Bookmark not found");
    }

    if (bookmark.hunterProfileId !== hunterProfile.id) {
      return toActionState("ERROR", "Not authorized");
    }

    await prisma.bountyBookmark.update({
      where: { id: bookmarkId },
      data: {
        notes: notes ? String(notes).slice(0, 500) : null,
      },
    });

    revalidatePath(marketplacePath());
    return toActionState("SUCCESS", "Notes updated");
  } catch (error) {
    return fromErrorToActionState(error, formData);
  }
};

/**
 * Delete a bookmark
 */
export const deleteBookmark = async (
  _actionState: ActionState,
  formData: FormData
): Promise<ActionState> => {
  const { user } = await getAuthOrRedirect();

  try {
    const hunterProfile = await prisma.hunterProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    if (!hunterProfile) {
      return toActionState("ERROR", "Hunter profile not found");
    }

    const bookmarkId = formData.get("bookmarkId");

    if (!bookmarkId || typeof bookmarkId !== "string") {
      return toActionState("ERROR", "Bookmark ID is required");
    }

    // Verify bookmark belongs to this hunter
    const bookmark = await prisma.bountyBookmark.findUnique({
      where: { id: bookmarkId },
      select: { hunterProfileId: true },
    });

    if (!bookmark) {
      return toActionState("ERROR", "Bookmark not found");
    }

    if (bookmark.hunterProfileId !== hunterProfile.id) {
      return toActionState("ERROR", "Not authorized");
    }

    await prisma.bountyBookmark.delete({
      where: { id: bookmarkId },
    });

    revalidatePath(marketplacePath());
    return toActionState("SUCCESS", "Bookmark deleted");
  } catch (error) {
    return fromErrorToActionState(error, formData);
  }
};
