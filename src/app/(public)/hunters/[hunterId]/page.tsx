import {
  Award,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Github,
  Globe,
  Star,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  getPublicHunterProfile,
  type PublicHunterProfile,
} from "@/features/hunter/queries/get-public-hunter-profile";
import { RatingDisplay } from "@/features/review/components/rating-display";
import { hunterDirectoryPath } from "@/paths";
import { fromCent } from "@/utils/currency";

type PageProps = {
  params: Promise<{ hunterId: string }>;
};

export default async function PublicHunterProfilePage({ params }: PageProps) {
  const { hunterId } = await params;
  const profile = await getPublicHunterProfile(hunterId);

  if (!profile) {
    notFound();
  }

  const initials = profile.displayName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const memberSince = new Date(profile.createdAt).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      {/* Back Link */}
      <div>
        <Link
          href={hunterDirectoryPath()}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Back to Hunter Directory
        </Link>
      </div>

      {/* Profile Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-6">
            {/* Avatar */}
            <Avatar className="h-24 w-24 sm:h-32 sm:w-32">
              <AvatarImage src={profile.avatarUrl || undefined} alt={profile.displayName} />
              <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
            </Avatar>

            {/* Info */}
            <div className="flex-1 space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-bold">{profile.displayName}</h1>
                  {profile.isAvailable && (
                    <Badge variant="outline" className="border-green-500 text-green-600">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Available for Work
                    </Badge>
                  )}
                </div>
                {profile.headline && (
                  <p className="text-lg text-muted-foreground mt-1">{profile.headline}</p>
                )}
              </div>

              {/* Stats Row */}
              <div className="flex flex-wrap gap-6 text-sm">
                {profile.avgRating !== null && (
                  <div className="flex items-center gap-2">
                    <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                    <span className="font-semibold text-lg">{profile.avgRating.toFixed(1)}</span>
                    <span className="text-muted-foreground">
                      ({profile.totalReviews} review{profile.totalReviews !== 1 ? "s" : ""})
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Award className="h-5 w-5" />
                  <span>{profile.totalBounties} bounties completed</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-5 w-5" />
                  <span>Member since {memberSince}</span>
                </div>
              </div>

              {/* Links */}
              <div className="flex flex-wrap gap-2">
                {profile.portfolioUrl && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={profile.portfolioUrl} target="_blank" rel="noopener noreferrer">
                      <Globe className="h-4 w-4 mr-2" />
                      Portfolio
                      <ExternalLink className="h-3 w-3 ml-1" />
                    </a>
                  </Button>
                )}
                {profile.githubUrl && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
                      <Github className="h-4 w-4 mr-2" />
                      GitHub
                      <ExternalLink className="h-3 w-3 ml-1" />
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {/* Bio */}
          {profile.bio && (
            <Card>
              <CardHeader>
                <CardTitle>About</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-muted-foreground">{profile.bio}</p>
              </CardContent>
            </Card>
          )}

          {/* Skills */}
          {profile.skills.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Skills</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {profile.skills.map((skill: string) => (
                    <Badge key={skill} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Reviews */}
          {profile.reviewsReceived && profile.reviewsReceived.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Recent Reviews</CardTitle>
                <CardDescription>
                  Feedback from organizations {profile.displayName} has worked with
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {profile.reviewsReceived.map((review: PublicHunterProfile["reviewsReceived"][number], idx: number) => (
                  <div key={review.id}>
                    {idx > 0 && <Separator className="my-4" />}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <RatingDisplay rating={review.rating} />
                        <span className="text-xs text-muted-foreground">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      {review.title && <p className="font-medium">{review.title}</p>}
                      {review.comment && (
                        <p className="text-sm text-muted-foreground">{review.comment}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        For: {review.bountyClaim.ticket.title} —{" "}
                        {review.bountyClaim.ticket.organization.name}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          {/* Completed Bounties */}
          {profile.bountyClaims && profile.bountyClaims.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Recent Bounties</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {profile.bountyClaims.map((claim: PublicHunterProfile["bountyClaims"][number]) => (
                  <div key={claim.id} className="space-y-1">
                    <p className="font-medium text-sm truncate">{claim.ticket.title}</p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{claim.ticket.organization.name}</span>
                      <span className="text-green-600 font-medium">
                        {fromCent(claim.payout?.amountCents || claim.ticket.bounty)}
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Quick Stats */}
          <Card>
            <CardHeader>
              <CardTitle>Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Bounties</span>
                <span className="font-medium">{profile.totalBounties}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Reviews</span>
                <span className="font-medium">{profile.totalReviews}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Average Rating</span>
                <span className="font-medium">
                  {profile.avgRating !== null ? `${profile.avgRating.toFixed(1)} / 5` : "N/A"}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
