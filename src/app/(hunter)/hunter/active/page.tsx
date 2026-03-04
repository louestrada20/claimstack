import { Briefcase } from "lucide-react";
import Link from "next/link";
import { Heading } from "@/components/heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { ActiveClaimCard } from "@/features/bounty-claim/components/active-claim-card";
import {
  getHunterActiveClaims,
  getHunterClaimStats,
} from "@/features/bounty-claim/queries";
import { getHunterProfile } from "@/features/hunter/queries/get-hunter-profile";
import { hunterMarketplacePath } from "@/paths";

type ActiveClaim = Awaited<ReturnType<typeof getHunterActiveClaims>>[number];

export default async function HunterActiveBountiesPage() {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  const hunterProfile = await getHunterProfile(user.id);

  if (!hunterProfile) {
    return null; // Layout handles redirect
  }

  const [activeClaims, stats] = await Promise.all([
    getHunterActiveClaims(hunterProfile.id),
    getHunterClaimStats(hunterProfile.id),
  ]);

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Heading
        title="Active Bounties"
        description="Bounties you are currently working on"
      />

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.pending}</div>
            <p className="text-sm text-muted-foreground">Pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.active}</div>
            <p className="text-sm text-muted-foreground">In Progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.submitted}</div>
            <p className="text-sm text-muted-foreground">Submitted</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">
              {stats.successRate !== null ? `${stats.successRate}%` : "—"}
            </div>
            <p className="text-sm text-muted-foreground">Success Rate</p>
          </CardContent>
        </Card>
      </div>

      {/* Active Claims */}
      {activeClaims.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Briefcase className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No active bounties</h3>
            <p className="text-muted-foreground text-center max-w-md mb-4">
              You don&apos;t have any active bounty claims. Browse the marketplace
              to find bounties to work on.
            </p>
            <Button asChild>
              <Link href={hunterMarketplacePath()}>Browse Marketplace</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">
              {activeClaims.length} Active Claim
              {activeClaims.length !== 1 ? "s" : ""}
            </h3>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {activeClaims.map((claim: ActiveClaim) => (
              <ActiveClaimCard key={claim.id} claim={claim} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
