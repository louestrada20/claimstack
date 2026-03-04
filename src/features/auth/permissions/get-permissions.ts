import { prisma } from "@/lib/prisma";

/**
 * Unified Permission Service
 *
 * Consolidates all permission checks into a single source of truth.
 * Returns a comprehensive permission object based on:
 * - User's membership role (ADMIN vs MEMBER)
 * - User's membership permission flags (canDeleteTicket, canUpdateTicket, canResolveTickets)
 * - Organization ownership (creatorUserId)
 * - Resource ownership (if resource provided)
 *
 * @see docs/ARCHITECTURE-IMPROVEMENTS.md for decisions
 */

type ResourceType = "ticket" | "comment" | "attachment";

type Resource = {
  type: ResourceType;
  id: string;
  userId: string | null; // The owner of the resource
};

type GetPermissionsParams = {
  userId: string;
  organizationId: string;
  resource?: Resource;
};

export type Permissions = {
  // Role-based
  isAdmin: boolean;
  isMember: boolean;
  isOrgCreator: boolean;

  // Resource-based (if resource provided)
  isResourceOwner: boolean;

  // Ticket permissions
  canCreateTicket: boolean;
  canUpdateTicket: boolean;
  canDeleteTicket: boolean;
  canResolveTicket: boolean;

  // Approval permissions (admin-only)
  canApprovePublic: boolean;
  canApproveBounty: boolean;

  // Comment/Attachment permissions
  canDeleteComment: boolean;
  canDeleteAttachment: boolean;

  // Member management
  canManageMembers: boolean;
  canManageSubscription: boolean;

  // Organization management
  canDeleteOrganization: boolean;

  // Hunter/Bounty permissions
  canClaimBounty: boolean; // false if user is member of this org
};

/**
 * Get comprehensive permissions for a user in an organization context.
 *
 * Usage:
 * ```typescript
 * const permissions = await getPermissions({
 *   userId: user.id,
 *   organizationId: activeOrganization.id,
 *   resource: { type: "ticket", id: ticketId, userId: ticket.userId }
 * });
 *
 * if (!permissions.canDeleteTicket) {
 *   return toActionState("ERROR", "Not authorized");
 * }
 * ```
 */
export const getPermissions = async ({
  userId,
  organizationId,
  resource,
}: GetPermissionsParams): Promise<Permissions> => {
  // Fetch membership and organization in parallel
  const [membership, organization] = await Promise.all([
    prisma.membership.findUnique({
      where: {
        membershipId: {
          organizationId,
          userId,
        },
      },
    }),
    prisma.organization.findUnique({
      where: { id: organizationId },
      select: { creatorUserId: true },
    }),
  ]);

  // No membership = no permissions
  if (!membership) {
    return createEmptyPermissions();
  }

  // Base role checks
  const isAdmin = membership.membershipRole === "ADMIN";
  const isMember = membership.membershipRole === "MEMBER";
  const isOrgCreator = organization?.creatorUserId === userId;

  // Resource ownership check
  const isResourceOwner = resource ? resource.userId === userId : false;

  // Build permission object based on role and flags
  return {
    // Role-based
    isAdmin,
    isMember,
    isOrgCreator,

    // Resource-based
    isResourceOwner,

    // Ticket permissions - from membership flags
    canCreateTicket: true, // All members can create
    canUpdateTicket: membership.canUpdateTicket,
    canDeleteTicket: isResourceOwner && membership.canDeleteTicket, // Must own + have permission
    canResolveTicket: membership.canResolveTickets,

    // Approval permissions - admin or org creator
    canApprovePublic: isAdmin || isOrgCreator,
    canApproveBounty: isAdmin || isOrgCreator,

    // Comment/Attachment - owner or admin can delete
    canDeleteComment: resource?.type === "comment"
      ? (isResourceOwner || isAdmin)
      : false,
    canDeleteAttachment: resource?.type === "attachment"
      ? (isResourceOwner || isAdmin)
      : false,

    // Member management - admin only
    canManageMembers: isAdmin || isOrgCreator,
    canManageSubscription: isAdmin || isOrgCreator,

    // Organization deletion - creator only
    canDeleteOrganization: isOrgCreator,

    // Hunter/Bounty - members CANNOT claim on their own org
    canClaimBounty: false, // User is a member, so they can't claim
  };
};

/**
 * Check if a user can claim bounties on a specific organization.
 * Returns true only if user is NOT a member of that organization.
 *
 * Core Rule: "You cannot claim bounties on organizations where you are a member."
 */
export const canUserClaimBounty = async ({
  userId,
  organizationId,
}: {
  userId: string;
  organizationId: string;
}): Promise<boolean> => {
  const membership = await prisma.membership.findUnique({
    where: {
      membershipId: {
        organizationId,
        userId,
      },
    },
    select: { userId: true }, // Minimal query
  });

  // Can claim only if NOT a member
  return membership === null;
};

/**
 * Returns empty permissions object (no access)
 */
function createEmptyPermissions(): Permissions {
  return {
    isAdmin: false,
    isMember: false,
    isOrgCreator: false,
    isResourceOwner: false,
    canCreateTicket: false,
    canUpdateTicket: false,
    canDeleteTicket: false,
    canResolveTicket: false,
    canApprovePublic: false,
    canApproveBounty: false,
    canDeleteComment: false,
    canDeleteAttachment: false,
    canManageMembers: false,
    canManageSubscription: false,
    canDeleteOrganization: false,
    canClaimBounty: false,
  };
}

/**
 * Quick check for admin role (for use in actions that just need admin check)
 */
export const isUserAdmin = async ({
  userId,
  organizationId,
}: {
  userId: string;
  organizationId: string;
}): Promise<boolean> => {
  const membership = await prisma.membership.findUnique({
    where: {
      membershipId: {
        organizationId,
        userId,
      },
    },
    select: { membershipRole: true },
  });

  return membership?.membershipRole === "ADMIN";
};

/**
 * Quick check for organization creator
 */
export const isUserOrgCreator = async ({
  userId,
  organizationId,
}: {
  userId: string;
  organizationId: string;
}): Promise<boolean> => {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { creatorUserId: true },
  });

  return organization?.creatorUserId === userId;
};
