"use server";


import { getPermissions } from "@/features/auth/permissions";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import {prisma} from "@/lib/prisma";

export const getCredentials = async (organizationId: string) => {
    const { user } = await getAuthOrRedirect();

    const permissions = await getPermissions({
        userId: user.id,
        organizationId,
    });

    if (!permissions.canManageMembers) {
        return []; // Return empty array if not authorized
    }

    return await prisma.credential.findMany({
        where: {
            organizationId,
        },
        select: {
            id: true,
            createdAt: true,
            name: true,
            lastUsed: true,
            revokedAt: true,
        }
    })
}