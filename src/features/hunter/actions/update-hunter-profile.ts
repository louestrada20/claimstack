"use server";

import * as Sentry from "@sentry/nextjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  ActionState,
  fromErrorToActionState,
  toActionState,
} from "@/components/form/utils/to-action-state";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { prisma } from "@/lib/prisma";
import { captureSentryError } from "@/lib/sentry/capture-error";
import { hunterProfilePath } from "@/paths";

const updateHunterProfileSchema = z.object({
  displayName: z.string().min(1, "Display name is required").max(100),
  headline: z.string().max(200).optional(),
  bio: z.string().max(2000).optional(),
  portfolioUrl: z.string().url().optional().or(z.literal("")),
  githubUrl: z.string().url().optional().or(z.literal("")),
  skills: z.string().optional(),
  isAvailable: z.coerce.boolean().optional(),
});

export const updateHunterProfile = async (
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
      message: "Updating hunter profile",
      level: "info",
      data: { userId: user.id },
    });

    // Check if profile exists
    const existingProfile = await prisma.hunterProfile.findUnique({
      where: { userId: user.id },
    });

    if (!existingProfile) {
      return toActionState("ERROR", "Hunter profile not found");
    }

    const data = updateHunterProfileSchema.parse({
      displayName: formData.get("displayName"),
      headline: formData.get("headline") || undefined,
      bio: formData.get("bio") || undefined,
      portfolioUrl: formData.get("portfolioUrl") || undefined,
      githubUrl: formData.get("githubUrl") || undefined,
      skills: formData.get("skills") || undefined,
      isAvailable: formData.get("isAvailable") === "true",
    });

    // Parse skills from comma-separated string
    const skillsArray = data.skills
      ? data.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : existingProfile.skills;

    await prisma.hunterProfile.update({
      where: { userId: user.id },
      data: {
        displayName: data.displayName,
        headline: data.headline || null,
        bio: data.bio || null,
        portfolioUrl: data.portfolioUrl || null,
        githubUrl: data.githubUrl || null,
        skills: skillsArray,
        isAvailable: data.isAvailable ?? existingProfile.isAvailable,
      },
    });

    revalidatePath(hunterProfilePath());

    return toActionState("SUCCESS", "Profile updated successfully");
  } catch (error) {
    captureSentryError(error, {
      userId: user.id,
      action: "update-hunter-profile",
      level: "error",
    });

    return fromErrorToActionState(error, formData);
  }
};
