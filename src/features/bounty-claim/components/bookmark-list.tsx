"use client";

import { Bookmark, Calendar, Clock, DollarSign, ExternalLink, Trash2 } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { EMPTY_ACTION_STATE } from "@/components/form/utils/to-action-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TicketStatus } from "@/generated/prisma/enums";
import { hunterBountyPath } from "@/paths";
import { fromCent } from "@/utils/currency";
import { deleteBookmark } from "../actions/toggle-bookmark";
import { type BookmarkWithTicket } from "../types/bookmark";

type BookmarkListProps = {
  bookmarks: BookmarkWithTicket[];
};

const statusConfig: Record<
  TicketStatus,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  OPEN: { label: "Open", variant: "default" },
  IN_PROGRESS: { label: "In Progress", variant: "secondary" },
  DONE: { label: "Completed", variant: "outline" },
};

function BookmarkItem({ bookmark }: { bookmark: BookmarkWithTicket }) {
  const [_actionState, action, isPending] = useActionState(
    deleteBookmark,
    EMPTY_ACTION_STATE
  );

  const { ticket } = bookmark;
  const status = statusConfig[ticket.status];
  const isExpired = new Date(ticket.deadline) < new Date();
  const hasActiveClaim = ticket.bountyClaims.some(
    (claim) => claim.status === "ACTIVE" || claim.status === "PENDING"
  );

  const handleDelete = () => {
    const formData = new FormData();
    formData.set("bookmarkId", bookmark.id);
    action(formData);
  };

  return (
    <Card className="group">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <Link href={hunterBountyPath(ticket.id)}>
              <CardTitle className="text-lg line-clamp-1 hover:underline">
                {ticket.title}
              </CardTitle>
            </Link>
            <p className="text-sm text-muted-foreground mt-1">
              {ticket.organization.name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={status.variant}>{status.label}</Badge>
            {isExpired && <Badge variant="destructive">Expired</Badge>}
            {hasActiveClaim && <Badge variant="secondary">Claimed</Badge>}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
          {ticket.content}
        </p>

        {bookmark.notes && (
          <div className="bg-muted rounded-md p-3 mb-4">
            <p className="text-sm italic text-muted-foreground">
              <Bookmark className="h-3 w-3 inline mr-1" />
              {bookmark.notes}
            </p>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1 font-semibold text-green-600">
              <DollarSign className="h-4 w-4" />
              {fromCent(ticket.bounty)}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              {new Date(ticket.deadline).toLocaleDateString()}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              Saved {new Date(bookmark.createdAt).toLocaleDateString()}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDelete}
              disabled={isPending}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
              <span className="sr-only">Remove bookmark</span>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href={hunterBountyPath(ticket.id)}>
                View Bounty
                <ExternalLink className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function BookmarkList({ bookmarks }: BookmarkListProps) {
  if (bookmarks.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Bookmark className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No saved bounties yet</h3>
          <p className="text-muted-foreground text-center max-w-sm mb-4">
            Browse the marketplace and save bounties you&apos;re interested in
            to keep track of them here.
          </p>
          <Button asChild>
            <Link href="/hunter/marketplace">Browse Marketplace</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {bookmarks.map((bookmark) => (
        <BookmarkItem key={bookmark.id} bookmark={bookmark} />
      ))}
    </div>
  );
}
