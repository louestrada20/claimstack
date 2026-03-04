import * as Sentry from "@sentry/nextjs";
import { NotificationType } from '@/generated/prisma/client';
import { inngest } from "@/lib/inngest";
import { prisma } from "@/lib/prisma";
import { toCurrencyFromCent } from "@/utils/currency";
import { createNotification } from "../data/create-notification";
import {
  sendEmailClaimApproved,
  sendEmailClaimRejected,
  sendEmailNewClaim,
  sendEmailPayoutCompleted,
  sendEmailSolutionSubmitted,
} from "../emails/send-bounty-emails";
import {
  shouldSendEmailNotification,
  shouldSendInAppNotification,
} from "../queries";

export type BountyNotificationEventArgs = {
  data: {
    type:
      | "claim_approved"
      | "claim_rejected"
      | "new_claim"
      | "solution_submitted"
      | "payout_completed";
    claimId: string;
    ticketId: string;
    organizationId: string;
    // For claim_approved/rejected/payout, this is the hunter's userId
    // For new_claim/solution_submitted, this is for org admin lookup
    hunterUserId?: string;
    reviewMessage?: string;
    solutionMessage?: string;
    solutionUrl?: string;
  };
};

/**
 * Inngest function to handle bounty notifications.
 * Sends both in-app and email notifications based on user preferences.
 */
export const bountyNotificationEvent = inngest.createFunction(
  { id: "bounty-notification" },
  { event: "app/bounty.notification" },
  async ({ event, step }) => {
    const { type, claimId, ticketId, organizationId, reviewMessage, solutionMessage, solutionUrl } =
      event.data;

    // Step 1: Fetch claim and related data
    const claim = await step.run("fetch-claim-data", async () => {
      try {
        return await prisma.bountyClaim.findUniqueOrThrow({
          where: { id: claimId },
          include: {
            ticket: {
              select: {
                id: true,
                title: true,
                bounty: true,
              },
            },
            hunterProfile: {
              select: {
                id: true,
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
          },
        });
      } catch (error) {
        Sentry.captureException(error, {
          tags: { feature: "notifications", action: "fetch-claim" },
          extra: { claimId },
        });
        throw error;
      }
    });

    // Step 2: Fetch organization and admins
    const orgData = await step.run("fetch-org-data", async () => {
      try {
        const org = await prisma.organization.findUniqueOrThrow({
          where: { id: organizationId },
          select: {
            name: true,
            memberships: {
              where: {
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
            },
          },
        });
        return org;
      } catch (error) {
        Sentry.captureException(error, {
          tags: { feature: "notifications", action: "fetch-org" },
          extra: { organizationId },
        });
        throw error;
      }
    });

    const bountyAmount = toCurrencyFromCent(claim.ticket.bounty);
    const ticketUrl = `${process.env.NEXT_PUBLIC_APP_URL}/tickets/${ticketId}`;
    const hunterDashboardUrl = `${process.env.NEXT_PUBLIC_APP_URL}/hunter/dashboard`;
    const hunterBountyUrl = `${process.env.NEXT_PUBLIC_APP_URL}/hunter/bounties/${ticketId}`;

    // Step 3: Handle notification based on type
    switch (type) {
      case "claim_approved": {
        // Notify hunter
        const hunterUserId = claim.hunterProfile.user.id;
        const hunterEmail = claim.hunterProfile.user.email;

        // Check preferences and send in-app notification
        const shouldInApp = await step.run("check-hunter-inapp-pref", async () => {
          return shouldSendInAppNotification(hunterUserId);
        });

        if (shouldInApp) {
          await step.run("create-hunter-notification", async () => {
            return createNotification({
              userId: hunterUserId,
              type: NotificationType.CLAIM_APPROVED,
              title: "Bounty Approved!",
              message: `Your solution for "${claim.ticket.title}" was approved. Bounty: ${bountyAmount}`,
              ticketId,
              claimId,
              organizationId,
              groupKey: `ticket:${ticketId}`,
            });
          });
        }

        // Check preferences and send email
        const shouldEmail = await step.run("check-hunter-email-pref", async () => {
          return shouldSendEmailNotification(hunterUserId, "claimApproved");
        });

        if (shouldEmail) {
          await step.run("send-hunter-email", async () => {
            try {
              const result = await sendEmailClaimApproved(
                hunterEmail,
                claim.hunterProfile.displayName,
                claim.ticket.title,
                bountyAmount,
                orgData.name,
                hunterBountyUrl
              );
              if (result.error) {
                throw new Error(`Email error: ${result.error.message}`);
              }
              return result;
            } catch (error) {
              Sentry.captureException(error, {
                tags: { feature: "notifications", action: "send-claim-approved-email" },
                extra: { claimId, hunterUserId },
              });
              throw error;
            }
          });
        }
        break;
      }

      case "claim_rejected": {
        // Notify hunter
        const hunterUserId = claim.hunterProfile.user.id;
        const hunterEmail = claim.hunterProfile.user.email;

        const shouldInApp = await step.run("check-hunter-inapp-pref", async () => {
          return shouldSendInAppNotification(hunterUserId);
        });

        if (shouldInApp) {
          await step.run("create-hunter-notification", async () => {
            return createNotification({
              userId: hunterUserId,
              type: NotificationType.CLAIM_REJECTED,
              title: "Bounty Claim Not Approved",
              message: reviewMessage
                ? `Your solution for "${claim.ticket.title}" was not approved: "${reviewMessage}"`
                : `Your solution for "${claim.ticket.title}" was not approved.`,
              ticketId,
              claimId,
              organizationId,
              groupKey: `ticket:${ticketId}`,
            });
          });
        }

        const shouldEmail = await step.run("check-hunter-email-pref", async () => {
          return shouldSendEmailNotification(hunterUserId, "claimRejected");
        });

        if (shouldEmail) {
          await step.run("send-hunter-email", async () => {
            try {
              const result = await sendEmailClaimRejected(
                hunterEmail,
                claim.hunterProfile.displayName,
                claim.ticket.title,
                orgData.name,
                reviewMessage,
                hunterBountyUrl
              );
              if (result.error) {
                throw new Error(`Email error: ${result.error.message}`);
              }
              return result;
            } catch (error) {
              Sentry.captureException(error, {
                tags: { feature: "notifications", action: "send-claim-rejected-email" },
                extra: { claimId, hunterUserId },
              });
              throw error;
            }
          });
        }
        break;
      }

      case "new_claim": {
        // Notify all org admins
        for (const membership of orgData.memberships) {
          const adminUserId = membership.user.id;
          const adminEmail = membership.user.email;

          const shouldInApp = await step.run(`check-admin-inapp-${adminUserId}`, async () => {
            return shouldSendInAppNotification(adminUserId);
          });

          if (shouldInApp) {
            await step.run(`create-admin-notification-${adminUserId}`, async () => {
              return createNotification({
                userId: adminUserId,
                type: NotificationType.NEW_CLAIM,
                title: "New Bounty Claim",
                message: `${claim.hunterProfile.displayName} claimed "${claim.ticket.title}" (${bountyAmount})`,
                ticketId,
                claimId,
                organizationId,
                groupKey: `ticket:${ticketId}`,
              });
            });
          }

          const shouldEmail = await step.run(`check-admin-email-${adminUserId}`, async () => {
            return shouldSendEmailNotification(adminUserId, "newClaim");
          });

          if (shouldEmail) {
            await step.run(`send-admin-email-${adminUserId}`, async () => {
              try {
                const result = await sendEmailNewClaim(
                  adminEmail,
                  membership.user.username,
                  claim.hunterProfile.displayName,
                  claim.ticket.title,
                  bountyAmount,
                  claim.proposalMessage ?? undefined,
                  ticketUrl
                );
                if (result.error) {
                  throw new Error(`Email error: ${result.error.message}`);
                }
                return result;
              } catch (error) {
                Sentry.captureException(error, {
                  tags: { feature: "notifications", action: "send-new-claim-email" },
                  extra: { claimId, adminUserId },
                });
                // Don't throw - continue notifying other admins
              }
            });
          }
        }
        break;
      }

      case "solution_submitted": {
        // Notify all org admins
        for (const membership of orgData.memberships) {
          const adminUserId = membership.user.id;
          const adminEmail = membership.user.email;

          const shouldInApp = await step.run(`check-admin-inapp-${adminUserId}`, async () => {
            return shouldSendInAppNotification(adminUserId);
          });

          if (shouldInApp) {
            await step.run(`create-admin-notification-${adminUserId}`, async () => {
              return createNotification({
                userId: adminUserId,
                type: NotificationType.SOLUTION_SUBMITTED,
                title: "Solution Submitted - Review Needed",
                message: `${claim.hunterProfile.displayName} submitted a solution for "${claim.ticket.title}"`,
                ticketId,
                claimId,
                organizationId,
                groupKey: `ticket:${ticketId}`,
              });
            });
          }

          const shouldEmail = await step.run(`check-admin-email-${adminUserId}`, async () => {
            return shouldSendEmailNotification(adminUserId, "solutionSubmitted");
          });

          if (shouldEmail) {
            await step.run(`send-admin-email-${adminUserId}`, async () => {
              try {
                const result = await sendEmailSolutionSubmitted(
                  adminEmail,
                  membership.user.username,
                  claim.hunterProfile.displayName,
                  claim.ticket.title,
                  bountyAmount,
                  solutionMessage,
                  solutionUrl,
                  ticketUrl
                );
                if (result.error) {
                  throw new Error(`Email error: ${result.error.message}`);
                }
                return result;
              } catch (error) {
                Sentry.captureException(error, {
                  tags: { feature: "notifications", action: "send-solution-submitted-email" },
                  extra: { claimId, adminUserId },
                });
                // Don't throw - continue notifying other admins
              }
            });
          }
        }
        break;
      }

      case "payout_completed": {
        // Notify hunter
        const hunterUserId = claim.hunterProfile.user.id;
        const hunterEmail = claim.hunterProfile.user.email;

        const shouldInApp = await step.run("check-hunter-inapp-pref", async () => {
          return shouldSendInAppNotification(hunterUserId);
        });

        if (shouldInApp) {
          await step.run("create-hunter-notification", async () => {
            return createNotification({
              userId: hunterUserId,
              type: NotificationType.PAYOUT_COMPLETED,
              title: "Payout Completed!",
              message: `Your payout of ${bountyAmount} for "${claim.ticket.title}" has been processed.`,
              ticketId,
              claimId,
              organizationId,
              groupKey: `ticket:${ticketId}`,
            });
          });
        }

        const shouldEmail = await step.run("check-hunter-email-pref", async () => {
          return shouldSendEmailNotification(hunterUserId, "payoutStatus");
        });

        if (shouldEmail) {
          await step.run("send-hunter-email", async () => {
            try {
              const result = await sendEmailPayoutCompleted(
                hunterEmail,
                claim.hunterProfile.displayName,
                claim.ticket.title,
                bountyAmount,
                hunterDashboardUrl
              );
              if (result.error) {
                throw new Error(`Email error: ${result.error.message}`);
              }
              return result;
            } catch (error) {
              Sentry.captureException(error, {
                tags: { feature: "notifications", action: "send-payout-completed-email" },
                extra: { claimId, hunterUserId },
              });
              throw error;
            }
          });
        }
        break;
      }
    }

    return { event, processed: true };
  }
);
