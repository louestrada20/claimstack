import { getPermissions } from "@/features/auth/permissions";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import {prisma} from "@/lib/prisma";

export const getInvitations = async (organizationId: string) => {
    const { user } = await getAuthOrRedirect();

    const permissions = await getPermissions({
        userId: user.id,
        organizationId,
    });

    if (!permissions.canManageMembers) {
        return []; // Return empty array if not authorized
    }

   return await prisma.invitation.findMany({
        where: {
            organizationId,
        },
        select: {
            email: true,
            createdAt: true,
            organizationId: true,
            invitedByUser: {
                select: {
                    email: true,
                    username: true,
                },
            },
            status: true,
        }
    })
}