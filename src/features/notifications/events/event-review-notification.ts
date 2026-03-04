import * as Sentry from "@sentry/nextjs";
import { NotificationType } from '@/generated/prisma/client';
import { inngest } from "@/lib/inngest";
import { prisma } from "@/lib/prisma";
import { createNotification } from "../data/create-notification";
import { sendEmailReviewReceived } from "../emails/send-review-emails";
import {
  shouldSendEmailNotification,
  shouldSendInAppNotification,
} from "../queries";

export type ReviewNotificationEventArgs = {
  data: {
    type: "REVIEW_RECEIVED" | "ORG_REVIEW_RECEIVED" | "REVIEW_REMINDER";
    reviewId: string;
    recipientUserId: string;
    reviewerName: string;
    rating: number;
    ticketTitle: string;
  };
};

/**
 * Inngest function to handle review notifications.
 * Sends both in-app and email notifications based on user preferences.
 */
export const reviewNotificationEvent = inngest.createFunction(
  { id: "review-notification" },
  { event: "app/review.notification" },
  async ({ event, step }) => {
    const { type, reviewId, recipientUserId, reviewerName, rating, ticketTitle } =
      event.data;

    // Step 1: Fetch review and recipient data
    const review = await step.run("fetch-review-data", async () => {
      try {
        return await prisma.review.findUniqueOrThrow({
          where: { id: reviewId },
          include: {
            hunterProfile: {
              select: {
                displayName: true,
                user: {
                  select: {
                    id: true,
                    email: true,
                    username: true,
                  },
                },
              },
            },
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
            bountyClaim: {
              select: {
                ticketId: true,
                ticket: {
                  select: {
                    title: true,
                    organizationId: true,
                  },
                },
              },
            },
          },
        });
      } catch (error) {
        Sentry.captureException(error, {
          tags: { feature: "notifications", action: "fetch-review" },
          extra: { reviewId },
        });
        throw error;
      }
    });

    // Step 2: Fetch recipient user data
    const recipient = await step.run("fetch-recipient", async () => {
      try {
        return await prisma.user.findUniqueOrThrow({
          where: { id: recipientUserId },
          select: {
            id: true,
            email: true,
            username: true,
          },
        });
      } catch (error) {
        Sentry.captureException(error, {
          tags: { feature: "notifications", action: "fetch-recipient" },
          extra: { recipientUserId },
        });
        throw error;
      }
    });

    const reviewUrl = `${process.env.NEXT_PUBLIC_APP_URL}/hunter/reviews`;

    // Step 3: Handle notification based on type
    switch (type) {
      case "REVIEW_RECEIVED": {
        // Hunter received a review from an organization

        // Check preferences and send in-app notification
        const shouldInApp = await step.run("check-inapp-pref", async () => {
          return shouldSendInAppNotification(recipientUserId);
        });

        if (shouldInApp) {
          await step.run("create-inapp-notification", async () => {
            return createNotification({
              userId: recipientUserId,
              type: NotificationType.REVIEW_RECEIVED,
              title: "New Review Received!",
              message: `${reviewerName} left you a ${rating}-star review for "${ticketTitle}"`,
              ticketId: review.bountyClaim.ticketId,
              claimId: review.bountyClaimId,
              organizationId: review.bountyClaim.ticket.organizationId,
              groupKey: `review:${reviewId}`,
            });
          });
        }

        // Check preferences and send email
        const shouldEmail = await step.run("check-email-pref", async () => {
          return shouldSendEmailNotification(recipientUserId, "newReview");
        });

        if (shouldEmail) {
          await step.run("send-email", async () => {
            try {
              const result = await sendEmailReviewReceived(
                recipient.email,
                review.hunterProfile?.displayName ?? recipient.username,
                reviewerName,
                rating,
                ticketTitle,
                review.comment ?? undefined,
                reviewUrl
              );
              if (result.error) {
                throw new Error(`Email error: ${result.error.message}`);
              }
              return result;
            } catch (error) {
              Sentry.captureException(error, {
                tags: { feature: "notifications", action: "send-review-email" },
                extra: { reviewId, recipientUserId },
              });
              throw error;
            }
          });
        }
        break;
      }

      case "ORG_REVIEW_RECEIVED": {
        // Organization received a review from a hunter
        // For now, we can notify org admins - implemented similarly to other org notifications

        // Get org admins
        const orgAdmins = await step.run("fetch-org-admins", async () => {
          return prisma.membership.findMany({
            where: {
              organizationId: review.organizationId!,
              membershipRole: "ADMIN",
              isActive: true,
            },
            select: {
              user: {
                select: {
                  id: true,
                  email: true,
                  username: true,
                },
              },
            },
          });
        });

        for (const membership of orgAdmins) {
          const adminUserId = membership.user.id;

          const shouldInApp = await step.run(`check-admin-inapp-${adminUserId}`, async () => {
            return shouldSendInAppNotification(adminUserId);
          });

          if (shouldInApp) {
            await step.run(`create-admin-notification-${adminUserId}`, async () => {
              return createNotification({
                userId: adminUserId,
                type: NotificationType.ORG_REVIEW_RECEIVED,
                title: "New Organization Review",
                message: `${reviewerName} left a ${rating}-star review for "${ticketTitle}"`,
                ticketId: review.bountyClaim.ticketId,
                claimId: review.bountyClaimId,
                organizationId: review.organizationId!,
                groupKey: `org-review:${reviewId}`,
              });
            });
          }
        }
        break;
      }

      case "REVIEW_REMINDER": {
        // Reminder to leave a review - for future implementation
        const shouldInApp = await step.run("check-inapp-pref", async () => {
          return shouldSendInAppNotification(recipientUserId);
        });

        if (shouldInApp) {
          await step.run("create-reminder-notification", async () => {
            return createNotification({
              userId: recipientUserId,
              type: NotificationType.REVIEW_REMINDER,
              title: "Don't forget to leave a review!",
              message: `You recently completed "${ticketTitle}". Share your experience by leaving a review.`,
              ticketId: review.bountyClaim.ticketId,
              claimId: review.bountyClaimId,
              organizationId: review.bountyClaim.ticket.organizationId,
              groupKey: `review-reminder:${review.bountyClaimId}`,
            });
          });
        }
        break;
      }
    }

    return { event, processed: true };
  }
);
