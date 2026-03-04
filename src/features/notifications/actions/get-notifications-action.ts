"use server";

import { getAuth } from "@/features/auth/actions/get-auth";
import {
  getRecentNotifications,
  getUnreadNotificationCount,
} from "../queries/get-notifications";

export type NotificationData = {
  notifications: Awaited<ReturnType<typeof getRecentNotifications>>;
  unreadCount: number;
};

export const getNotificationsAction = async (): Promise<NotificationData | null> => {
  const { user } = await getAuth();

  if (!user) {
    return null;
  }

  const [notifications, unreadCount] = await Promise.all([
    getRecentNotifications(user.id),
    getUnreadNotificationCount(user.id),
  ]);

  return { notifications, unreadCount };
};
