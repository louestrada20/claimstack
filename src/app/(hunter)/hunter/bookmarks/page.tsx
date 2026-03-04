import { redirect } from "next/navigation";
import { Heading } from "@/components/heading";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { BookmarkList } from "@/features/bounty-claim/components/bookmark-list";
import { getHunterBookmarks } from "@/features/bounty-claim/queries/get-bookmarks";
import { prisma } from "@/lib/prisma";
import { hunterProfileSetupPath } from "@/paths";

export default async function BookmarksPage() {
  const { user } = await getAuthOrRedirect();

  // Check if hunter has a profile
  const hunterProfile = await prisma.hunterProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });

  if (!hunterProfile) {
    redirect(hunterProfileSetupPath());
  }

  const bookmarks = await getHunterBookmarks(hunterProfile.id);

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Heading
        title="Saved Bounties"
        description="Keep track of bounties you're interested in"
      />

      <div className="text-sm text-muted-foreground">
        {bookmarks.length} saved {bookmarks.length === 1 ? "bounty" : "bounties"}
      </div>

      <BookmarkList bookmarks={bookmarks} />
    </div>
  );
}
