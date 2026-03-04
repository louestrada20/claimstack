import { Prisma } from '@/generated/prisma/client';

/**
 * Types for bounty bookmark feature
 */

// Bookmark with related ticket data
export type BookmarkWithTicket = Prisma.BountyBookmarkGetPayload<{
  include: {
    ticket: {
      select: {
        id: true;
        title: true;
        content: true;
        bounty: true;
        deadline: true;
        status: true;
        isPublic: true;
        createdAt: true;
        organization: {
          select: {
            id: true;
            name: true;
          };
        };
        bountyClaims: {
          select: {
            id: true;
            status: true;
          };
        };
      };
    };
  };
}>;

// Simple bookmark check result
export type BookmarkStatus = {
  isBookmarked: boolean;
  bookmarkId: string | null;
  notes: string | null;
};
