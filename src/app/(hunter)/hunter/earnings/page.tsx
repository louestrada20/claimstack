import { AlertCircle } from "lucide-react";
import { Heading } from "@/components/heading";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { PayoutHistory } from "@/features/bounty-claim/components/payout-history";
import {
  getAwaitingPayoutsCount,
  getPayoutHistory,
  getPayoutStats,
} from "@/features/bounty-claim/queries";
import { StripeConnectCard } from "@/features/hunter/components/stripe-connect-card";
import { getHunterProfile } from "@/features/hunter/queries/get-hunter-profile";
import { fromCent } from "@/utils/currency";

type HunterEarningsPageProps = {
  searchParams: Promise<{
    connect_success?: string;
    connect_refresh?: string;
  }>;
};

export default async function HunterEarningsPage({
  searchParams,
}: HunterEarningsPageProps) {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  const hunterProfile = await getHunterProfile(user.id);
  const params = await searchParams;

  if (!hunterProfile) {
    return null;
  }

  const connectSuccess = params.connect_success === "true";
  const connectRefresh = params.connect_refresh === "true";

  // Fetch payout data
  const [payouts, payoutStats, awaitingCount] = await Promise.all([
    getPayoutHistory(hunterProfile.id),
    getPayoutStats(hunterProfile.id),
    getAwaitingPayoutsCount(hunterProfile.id),
  ]);

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Heading
        title="Earnings"
        description="Track your bounty earnings and payouts"
      />

      {/* Alert for pending payouts */}
      {awaitingCount > 0 && !hunterProfile.stripePayoutsEnabled && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Payouts Pending Setup</AlertTitle>
          <AlertDescription>
            You have {awaitingCount} payout{awaitingCount > 1 ? "s" : ""} ({fromCent(payoutStats.totalAwaiting)})
            waiting to be processed. Complete your payment account setup below to receive your earnings.
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader>
            <h3 className="text-sm font-medium">Total Earned</h3>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {fromCent(hunterProfile.totalEarnedCents)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-medium">Paid Out</h3>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {fromCent(payoutStats.totalPaid)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-medium">
              {payoutStats.totalAwaiting > 0 ? "Awaiting Setup" : "Processing"}
            </h3>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${payoutStats.totalAwaiting > 0 ? "text-amber-600" : "text-blue-600"}`}>
              {payoutStats.totalAwaiting > 0
                ? fromCent(payoutStats.totalAwaiting)
                : fromCent(payoutStats.totalPending)}
            </div>
            {payoutStats.totalAwaiting > 0 && !hunterProfile.stripePayoutsEnabled && (
              <p className="text-xs text-muted-foreground">
                Set up payment account below
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-medium">Bounties Completed</h3>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{hunterProfile.totalBounties}</div>
          </CardContent>
        </Card>
      </div>

      {/* Stripe Connect Card */}
      <StripeConnectCard
        stripeAccountId={hunterProfile.stripeAccountId}
        stripeOnboardingComplete={hunterProfile.stripeOnboardingComplete}
        stripePayoutsEnabled={hunterProfile.stripePayoutsEnabled}
        connectSuccess={connectSuccess}
        connectRefresh={connectRefresh}
        awaitingPayoutsCount={awaitingCount}
      />

      {/* Payout History */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-medium">Payout History</h3>
        </CardHeader>
        <CardContent>
          {payouts.length > 0 ? (
            <PayoutHistory payouts={payouts} />
          ) : (
            <p className="text-muted-foreground">
              {hunterProfile.stripePayoutsEnabled
                ? "No payouts yet. Complete bounties to start earning!"
                : "Set up your payment account above to start receiving bounty payouts."}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
