import { UserMode } from '@/generated/prisma/client';

export type AuthUser = {
    id: string;
    username: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    passwordHash?: string | null;
    activeMode: UserMode;
    hunterProfile?: { id: string } | null;
};