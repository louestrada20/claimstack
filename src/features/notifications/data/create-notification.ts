import { NotificationType } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";

type CreateNotificationInput = {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  ticketId?: string;
  claimId?: string;
  organizationId?: string;
  groupKey?: string;
};

/**
 * Create a new in-app notification for a user.
 */
export const createNotification = async (input: CreateNotificationInput) => {
  return prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      ticketId: input.ticketId,
      claimId: input.claimId,
      organizationId: input.organizationId,
      groupKey: input.groupKey,
    },
  });
};

/**
 * Create notifications for multiple users (e.g., all org admins).
 */
export const createNotificationsForUsers = async (
  userIds: string[],
  notification: Omit<CreateNotificationInput, "userId">
) => {
  return prisma.notification.createMany({
    data: userIds.map((userId) => ({
      userId,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      ticketId: notification.ticketId,
      claimId: notification.claimId,
      organizationId: notification.organizationId,
      groupKey: notification.groupKey,
    })),
  });
};
