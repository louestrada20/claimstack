import {
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  DollarSign,
  MessageSquare,
  Users,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Heading } from "@/components/heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { ClaimBountyForm } from "@/features/bounty-claim/components/claim-bounty-form";
import { getBountyDetails } from "@/features/bounty-claim/queries";
import { getHunterProfile } from "@/features/hunter/queries/get-hunter-profile";
import { hunterMarketplacePath } from "@/paths";
import { fromCent } from "@/utils/currency";

type BountyDetailPageProps = {
  params: Promise<{ ticketId: string }>;
};

export default async function BountyDetailPage({ params }: BountyDetailPageProps) {
  const { ticketId } = await params;

  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  const hunterProfile = await getHunterProfile(user.id);
  const bounty = await getBountyDetails(ticketId, hunterProfile?.id);

  if (!bounty) {
    notFound();
  }

  const deadlineDate = new Date(bounty.deadline);
  const isOverdue = deadlineDate < new Date();
  const daysLeft = Math.ceil(
    (deadlineDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );

  const _canClaim =
    hunterProfile &&
    hunterProfile.isAvailable &&
    !bounty.userClaim &&
    bounty.status === "OPEN";

  return (
    <div className="flex-1 flex flex-col gap-y-6">
      {/* Back link */}
      <div>
        <Button variant="ghost" size="sm" asChild>
          <Link href={hunterMarketplacePath()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Marketplace
          </Link>
        </Button>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <Heading title={bounty.title} description={bounty.content} />
        <Badge
          variant={bounty.userClaim ? "secondary" : "default"}
          className="shrink-0 text-base px-3 py-1"
        >
          {bounty.userClaim ? "Claimed" : "Available"}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Details */}
          <Card>
            <CardHeader>
              <CardTitle>Bounty Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-sm text-muted-foreground">Bounty</p>
                    <p className="font-semibold text-green-600 text-lg">
                      {fromCent(bounty.bounty)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Clock
                    className={`h-5 w-5 ${isOverdue ? "text-red-500" : "text-muted-foreground"}`}
                  />
                  <div>
                    <p className="text-sm text-muted-foreground">Deadline</p>
                    <p className={`font-medium ${isOverdue ? "text-red-500" : ""}`}>
                      {isOverdue
                        ? "Overdue"
                        : daysLeft === 0
                          ? "Due today"
                          : `${daysLeft} day${daysLeft !== 1 ? "s" : ""} left`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Organization</p>
                    <p className="font-medium">{bounty.organization.name}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Posted</p>
                    <p className="font-medium">
                      {new Date(bounty.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  {bounty.activeClaimsCount} active claim
                  {bounty.activeClaimsCount !== 1 ? "s" : ""}
                </div>
                <div className="flex items-center gap-1">
                  <MessageSquare className="h-4 w-4" />
                  {bounty._count.comments} comment
                  {bounty._count.comments !== 1 ? "s" : ""}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle>Description</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <p className="whitespace-pre-wrap">{bounty.content}</p>
              </div>
            </CardContent>
          </Card>

          {/* Active Hunters */}
          {bounty.bountyClaims.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Active Hunters</CardTitle>
                <CardDescription>
                  Hunters currently working on this bounty
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {bounty.bountyClaims.map((claim) => (
                    <div
                      key={claim.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          {claim.hunterProfile.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={claim.hunterProfile.avatarUrl}
                              alt={claim.hunterProfile.displayName}
                              className="h-10 w-10 rounded-full object-cover"
                            />
                          ) : (
                            <span className="text-sm font-medium">
                              {claim.hunterProfile.displayName.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="font-medium">{claim.hunterProfile.displayName}</p>
                          <p className="text-sm text-muted-foreground">
                            {claim.hunterProfile.totalBounties} bounties completed
                            {claim.hunterProfile.avgRating &&
                              ` • ${claim.hunterProfile.avgRating.toFixed(1)} rating`}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline">{claim.status}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Claim Card */}
          <Card>
            <CardHeader>
              <CardTitle>Claim This Bounty</CardTitle>
              <CardDescription>
                Start working on this bounty to earn {fromCent(bounty.bounty)}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!hunterProfile ? (
                <div className="text-center py-4">
                  <p className="text-muted-foreground mb-4">
                    You need a hunter profile to claim bounties.
                  </p>
                  <Button asChild>
                    <Link href="/hunter/profile/setup">Create Profile</Link>
                  </Button>
                </div>
              ) : !hunterProfile.isAvailable ? (
                <div className="text-center py-4">
                  <p className="text-muted-foreground mb-4">
                    Set your status to available to claim bounties.
                  </p>
                  <Button asChild variant="outline">
                    <Link href="/hunter/profile">Update Profile</Link>
                  </Button>
                </div>
              ) : bounty.userClaim ? (
                <div className="text-center py-4">
                  <Badge className="mb-4">{bounty.userClaim.status}</Badge>
                  <p className="text-muted-foreground">
                    You have already claimed this bounty.
                  </p>
                  <Button asChild className="mt-4" variant="outline">
                    <Link href="/hunter/active">View Your Claims</Link>
                  </Button>
                </div>
              ) : bounty.status !== "OPEN" ? (
                <div className="text-center py-4">
                  <p className="text-muted-foreground">
                    This bounty is no longer available for new claims.
                  </p>
                </div>
              ) : (
                <ClaimBountyForm ticketId={bounty.id} />
              )}
            </CardContent>
          </Card>

          {/* Posted By */}
          {bounty.user && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Posted By</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-sm font-medium">
                      {bounty.user.username.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium">{bounty.user.username}</p>
                    <p className="text-sm text-muted-foreground">
                      {bounty.organization.name}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
