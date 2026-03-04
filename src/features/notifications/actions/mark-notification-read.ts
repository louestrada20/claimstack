"use server";

import { revalidatePath } from "next/cache";
import {
  ActionState,
  fromErrorToActionState,
  toActionState,
} from "@/components/form/utils/to-action-state";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import {
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "@/features/notifications/queries/get-notifications";

/**
 * Mark a single notification as read.
 */
export const markAsRead = async (
  notificationId: string,
  _actionState: ActionState
): Promise<ActionState> => {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  try {
    await markNotificationAsRead(notificationId, user.id);
    revalidatePath("/", "layout");
    return toActionState("SUCCESS", "Notification marked as read");
  } catch (error) {
    return fromErrorToActionState(error);
  }
};

/**
 * Mark all notifications as read for the current user.
 */
export const markAllAsRead = async (
  _actionState: ActionState
): Promise<ActionState> => {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  try {
    await markAllNotificationsAsRead(user.id);
    revalidatePath("/", "layout");
    return toActionState("SUCCESS", "All notifications marked as read");
  } catch (error) {
    return fromErrorToActionState(error);
  }
};
