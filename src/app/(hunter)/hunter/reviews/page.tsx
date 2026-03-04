import { Heading } from "@/components/heading";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getHunterProfile } from "@/features/hunter/queries/get-hunter-profile";
import { ReviewSummary } from "@/features/review/components/review-summary";
import { getHunterReviews } from "@/features/review/queries/get-hunter-reviews";
import { getHunterReviewStatistics } from "@/features/review/queries/get-review-statistics";
import { HunterReviewsList } from "./_components/hunter-reviews-list";

export default async function HunterReviewsPage() {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  const hunterProfile = await getHunterProfile(user.id);

  if (!hunterProfile) {
    return null;
  }

  const [{ reviews, total }, statistics] = await Promise.all([
    getHunterReviews(hunterProfile.id, { limit: 10 }),
    getHunterReviewStatistics(hunterProfile.id),
  ]);

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Heading
        title="Reviews"
        description="Reviews from organizations you've worked with"
      />

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <ReviewSummary statistics={statistics} title="Your Reviews" />
        </div>

        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <h3 className="text-lg font-medium">Review History</h3>
            </CardHeader>
            <CardContent>
              <HunterReviewsList
                hunterProfileId={hunterProfile.id}
                initialReviews={reviews}
                initialTotal={total}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
