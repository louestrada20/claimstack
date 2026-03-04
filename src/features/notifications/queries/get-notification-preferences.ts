import { prisma } from "@/lib/prisma";

/**
 * Get notification preferences for a user.
 * Creates default preferences if none exist.
 */
export const getNotificationPreferences = async (userId: string) => {
  let preferences = await prisma.notificationPreferences.findUnique({
    where: { userId },
  });

  // Create default preferences if none exist
  if (!preferences) {
    preferences = await prisma.notificationPreferences.create({
      data: { userId },
    });
  }

  return preferences;
};

/**
 * Check if a user wants email notifications for a specific type.
 */
export const shouldSendEmailNotification = async (
  userId: string,
  notificationType:
    | "claimApproved"
    | "claimRejected"
    | "payoutStatus"
    | "newClaim"
    | "solutionSubmitted"
    | "newReview"
): Promise<boolean> => {
  const preferences = await getNotificationPreferences(userId);

  if (!preferences.emailEnabled) {
    return false;
  }

  switch (notificationType) {
    case "claimApproved":
      return preferences.emailOnClaimApproved;
    case "claimRejected":
      return preferences.emailOnClaimRejected;
    case "payoutStatus":
      return preferences.emailOnPayoutStatus;
    case "newClaim":
      return preferences.emailOnNewClaim;
    case "solutionSubmitted":
      return preferences.emailOnSolutionSubmitted;
    case "newReview":
      return preferences.emailOnNewReview;
    default:
      return true;
  }
};

/**
 * Check if a user wants in-app notifications.
 */
export const shouldSendInAppNotification = async (
  userId: string
): Promise<boolean> => {
  const preferences = await getNotificationPreferences(userId);
  return preferences.inAppEnabled;
};
