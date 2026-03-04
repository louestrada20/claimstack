"use server";

import * as Sentry from "@sentry/nextjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  ActionState,
  fromErrorToActionState,
  toActionState,
} from "@/components/form/utils/to-action-state";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { prisma } from "@/lib/prisma";
import { captureSentryError } from "@/lib/sentry/capture-error";
import { hunterDashboardPath } from "@/paths";

const createHunterProfileSchema = z.object({
  displayName: z.string().min(1, "Display name is required").max(100),
  headline: z.string().max(200).optional(),
  bio: z.string().max(2000).optional(),
  portfolioUrl: z.string().url().optional().or(z.literal("")),
  githubUrl: z.string().url().optional().or(z.literal("")),
  skills: z.string().optional(), // comma-separated skills
});

export const createHunterProfile = async (
  _actionState: ActionState,
  formData: FormData
) => {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  try {
    Sentry.addBreadcrumb({
      category: "hunter.action",
      message: "Creating hunter profile",
      level: "info",
      data: { userId: user.id },
    });

    // Check if profile already exists
    const existingProfile = await prisma.hunterProfile.findUnique({
      where: { userId: user.id },
    });

    if (existingProfile) {
      return toActionState("ERROR", "You already have a hunter profile");
    }

    const data = createHunterProfileSchema.parse({
      displayName: formData.get("displayName"),
      headline: formData.get("headline") || undefined,
      bio: formData.get("bio") || undefined,
      portfolioUrl: formData.get("portfolioUrl") || undefined,
      githubUrl: formData.get("githubUrl") || undefined,
      skills: formData.get("skills") || undefined,
    });

    // Parse skills from comma-separated string
    const skillsArray = data.skills
      ? data.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    // Create profile and update user mode in a transaction
    await prisma.$transaction(async (tx) => {
      await tx.hunterProfile.create({
        data: {
          userId: user.id,
          displayName: data.displayName,
          headline: data.headline || null,
          bio: data.bio || null,
          portfolioUrl: data.portfolioUrl || null,
          githubUrl: data.githubUrl || null,
          skills: skillsArray,
        },
      });

      // Switch user to hunter mode
      await tx.user.update({
        where: { id: user.id },
        data: { activeMode: "HUNTER" },
      });
    });
  } catch (error) {
    captureSentryError(error, {
      userId: user.id,
      action: "create-hunter-profile",
      level: "error",
    });

    return fromErrorToActionState(error, formData);
  }

  redirect(hunterDashboardPath());
};
