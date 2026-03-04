import { HunterProfile, User } from '@/generated/prisma/client';

export type HunterProfileWithUser = HunterProfile & {
  user: Pick<User, "id" | "username" | "email" | "firstName" | "lastName">;
};

export type HunterProfileBasic = Pick<
  HunterProfile,
  | "id"
  | "displayName"
  | "headline"
  | "avatarUrl"
  | "skills"
  | "isAvailable"
  | "totalEarnedCents"
  | "totalBounties"
  | "avgRating"
>;
