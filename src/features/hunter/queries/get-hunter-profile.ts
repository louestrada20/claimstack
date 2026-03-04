import { cache } from "react";
import { prisma } from "@/lib/prisma";

export const getHunterProfile = cache(async (userId: string) => {
  return prisma.hunterProfile.findUnique({
    where: { userId },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });
});

export const getHunterProfileById = cache(async (id: string) => {
  return prisma.hunterProfile.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });
});
