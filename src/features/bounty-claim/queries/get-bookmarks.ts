import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { type BookmarkStatus, type BookmarkWithTicket } from "../types/bookmark";

/**
 * Get all bookmarks for a hunter with ticket details
 */
export const getHunterBookmarks = cache(
  async (hunterProfileId: string): Promise<BookmarkWithTicket[]> => {
    const bookmarks = await prisma.bountyBookmark.findMany({
      where: { hunterProfileId },
      include: {
        ticket: {
          select: {
            id: true,
            title: true,
            content: true,
            bounty: true,
            deadline: true,
            status: true,
            isPublic: true,
            createdAt: true,
            organization: {
              select: {
                id: true,
                name: true,
              },
            },
            bountyClaims: {
              select: {
                id: true,
                status: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return bookmarks;
  }
);

/**
 * Check if a ticket is bookmarked by a hunter
 */
export const getBookmarkStatus = cache(
  async (hunterProfileId: string, ticketId: string): Promise<BookmarkStatus> => {
    const bookmark = await prisma.bountyBookmark.findUnique({
      where: {
        hunterProfileId_ticketId: {
          hunterProfileId,
          ticketId,
        },
      },
      select: {
        id: true,
        notes: true,
      },
    });

    return {
      isBookmarked: !!bookmark,
      bookmarkId: bookmark?.id ?? null,
      notes: bookmark?.notes ?? null,
    };
  }
);

/**
 * Get bookmark IDs for a list of tickets (for batch checking)
 */
export const getBookmarkedTicketIds = cache(
  async (hunterProfileId: string, ticketIds: string[]): Promise<Set<string>> => {
    const bookmarks = await prisma.bountyBookmark.findMany({
      where: {
        hunterProfileId,
        ticketId: { in: ticketIds },
      },
      select: { ticketId: true },
    });

    return new Set(bookmarks.map((b) => b.ticketId));
  }
);

/**
 * Get bookmark count for a hunter
 */
export const getBookmarkCount = cache(
  async (hunterProfileId: string): Promise<number> => {
    return prisma.bountyBookmark.count({
      where: { hunterProfileId },
    });
  }
);
