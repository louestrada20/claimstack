import {redirect} from "next/navigation";
import {getAuthOrRedirect} from "@/features/auth/queries/get-auth-or-redirect";
import {getMembership} from "@/features/memberships/queries/get-membership";
import {signInPath} from "@/paths";

/**
 * @deprecated Use `getAuthOrRedirect()` + `getPermissions()` instead.
 *
 * This function only checks for ADMIN role but doesn't account for:
 * - Organization creator (who may not have ADMIN role)
 * - Granular permissions (canManageMembers, canManageSubscription, etc.)
 *
 * Migration pattern:
 * ```typescript
 * // OLD
 * const { user } = await getAdminOrRedirect(organizationId);
 *
 * // NEW
 * const { user } = await getAuthOrRedirect();
 * const permissions = await getPermissions({ userId: user.id, organizationId });
 * if (!permissions.canManageMembers) {
 *   return toActionState("ERROR", "Not authorized");
 * }
 * ```
 *
 * @see src/features/auth/permissions/get-permissions.ts
 */
export const getAdminOrRedirect = async (organizationId: string) => {
    const auth = await getAuthOrRedirect();
    const membership = await getMembership({
        organizationId,
        userId: auth.user.id,
    });

    if (!membership) {
        redirect(signInPath());
    }

    if (membership.membershipRole !== "ADMIN") {
        redirect(signInPath());
    }

    return {...auth, membership};
}