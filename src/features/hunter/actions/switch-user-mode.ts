"use server";

import * as Sentry from "@sentry/nextjs";
import { redirect } from "next/navigation";
import {
  ActionState,
  fromErrorToActionState,
  toActionState,
} from "@/components/form/utils/to-action-state";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { UserMode } from '@/generated/prisma/client';
import { prisma } from "@/lib/prisma";
import { captureSentryError } from "@/lib/sentry/capture-error";
import {
  hunterDashboardPath,
  hunterProfileSetupPath,
  ticketsPath,
} from "@/paths";

export const switchUserMode = async (
  targetMode: UserMode,
  _actionState: ActionState
) => {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  try {
    Sentry.addBreadcrumb({
      category: "hunter.action",
      message: `Switching user mode to ${targetMode}`,
      level: "info",
      data: { userId: user.id, targetMode },
    });

    // If switching to HUNTER mode, check if profile exists
    if (targetMode === "HUNTER") {
      const hunterProfile = await prisma.hunterProfile.findUnique({
        where: { userId: user.id },
      });

      if (!hunterProfile) {
        // Redirect to hunter profile setup instead
        redirect(hunterProfileSetupPath());
      }
    }

    // If switching to ORGANIZATION mode, check if user has any memberships
    if (targetMode === "ORGANIZATION") {
      const membership = await prisma.membership.findFirst({
        where: { userId: user.id },
      });

      if (!membership) {
        return toActionState(
          "ERROR",
          "You must be a member of an organization to switch to Organization mode"
        );
      }
    }

    // Update user's active mode
    await prisma.user.update({
      where: { id: user.id },
      data: { activeMode: targetMode },
    });
  } catch (error) {
    // Don't capture redirect as error
    if (error instanceof Error && error.message === "NEXT_REDIRECT") {
      throw error;
    }

    captureSentryError(error, {
      userId: user.id,
      action: "switch-user-mode",
      level: "error",
      tags: { targetMode },
    });

    return fromErrorToActionState(error);
  }

  // Redirect to appropriate dashboard
  if (targetMode === "HUNTER") {
    redirect(hunterDashboardPath());
  } else {
    redirect(ticketsPath());
  }
};
