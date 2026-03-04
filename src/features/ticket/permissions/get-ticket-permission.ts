import {prisma} from "@/lib/prisma"

type GetTicketPermissions = {
    organizationId: string | undefined;
    userId: string | undefined;
}

/**
 * @deprecated Use `getPermissions()` from `@/features/auth/permissions` instead.
 *
 * This function only returns basic ticket permissions without:
 * - Resource ownership checks
 * - Role-based permissions
 * - Organization creator checks
 *
 * Migration pattern:
 * ```typescript
 * // OLD
 * const permissions = await getTicketPermissions({ organizationId, userId });
 *
 * // NEW
 * import { getPermissions } from "@/features/auth/permissions";
 * const permissions = await getPermissions({
 *   userId,
 *   organizationId,
 *   resource: { type: "ticket", id: ticketId, userId: ticketOwnerId },
 * });
 * ```
 *
 * @see src/features/auth/permissions/get-permissions.ts
 */
export const getTicketPermissions = async ({organizationId, userId}: GetTicketPermissions) => {
if (!organizationId || !userId) {
    return {
        canDeleteTicket: false,
        canUpdateTicket: false,
    };
}

const membership = await prisma.membership.findUnique({
    where: {
        membershipId: {
            organizationId,
            userId,
        },
    },
});

if (!membership) {
    return {
        canDeleteTicket: false,
        canUpdateTicket: false,
    }
}


return {
    canDeleteTicket: membership.canDeleteTicket,
    canUpdateTicket: membership.canUpdateTicket,
};

}