"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  ActionState,
  fromErrorToActionState,
  toActionState,
} from "@/components/form/utils/to-action-state";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { prisma } from "@/lib/prisma";

const preferencesSchema = z.object({
  emailEnabled: z.coerce.boolean().optional(),
  emailOnClaimApproved: z.coerce.boolean().optional(),
  emailOnClaimRejected: z.coerce.boolean().optional(),
  emailOnPayoutStatus: z.coerce.boolean().optional(),
  emailOnNewClaim: z.coerce.boolean().optional(),
  emailOnSolutionSubmitted: z.coerce.boolean().optional(),
  inAppEnabled: z.coerce.boolean().optional(),
  emailDigestEnabled: z.coerce.boolean().optional(),
  emailDigestFrequency: z.enum(["daily", "weekly"]).optional(),
});

/**
 * Update notification preferences for the current user.
 */
export const updateNotificationPreferences = async (
  _actionState: ActionState,
  formData: FormData
): Promise<ActionState> => {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  try {
    const rawData = Object.fromEntries(formData);
    const data = preferencesSchema.parse(rawData);

    await prisma.notificationPreferences.upsert({
      where: { userId: user.id },
      update: data,
      create: {
        userId: user.id,
        ...data,
      },
    });

    revalidatePath("/settings/notifications");
    return toActionState("SUCCESS", "Notification preferences updated");
  } catch (error) {
    return fromErrorToActionState(error, formData);
  }
};
