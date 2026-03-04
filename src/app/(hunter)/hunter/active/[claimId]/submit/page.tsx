import { ArrowLeft, Building2, DollarSign } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Heading } from "@/components/heading";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { SubmitSolutionForm } from "@/features/bounty-claim/components/submit-solution-form";
import { getClaimDetails } from "@/features/bounty-claim/queries";
import { getHunterProfile } from "@/features/hunter/queries/get-hunter-profile";
import { BountyClaimStatus } from '@/generated/prisma/client';
import { hunterActivePath } from "@/paths";
import { fromCent } from "@/utils/currency";

type SubmitSolutionPageProps = {
  params: Promise<{ claimId: string }>;
};

export default async function SubmitSolutionPage({ params }: SubmitSolutionPageProps) {
  const { claimId } = await params;

  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  const hunterProfile = await getHunterProfile(user.id);

  if (!hunterProfile) {
    redirect(hunterActivePath());
  }

  const claim = await getClaimDetails(claimId);

  if (!claim) {
    notFound();
  }

  // Verify ownership
  if (claim.hunterProfile.userId !== user.id) {
    redirect(hunterActivePath());
  }

  // Verify claim is in ACTIVE status
  if (claim.status !== BountyClaimStatus.ACTIVE) {
    redirect(hunterActivePath());
  }

  return (
    <div className="flex-1 flex flex-col gap-y-6 max-w-2xl">
      {/* Back link */}
      <div>
        <Button variant="ghost" size="sm" asChild>
          <Link href={hunterActivePath()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Active Bounties
          </Link>
        </Button>
      </div>

      <Heading
        title="Submit Solution"
        description="Submit your completed work for review"
      />

      {/* Bounty Summary */}
      <Card>
        <CardHeader>
          <CardTitle>{claim.ticket.title}</CardTitle>
          <CardDescription className="flex items-center gap-1">
            <Building2 className="h-3 w-3" />
            {claim.ticket.organization.name}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-lg font-semibold text-green-600">
            <DollarSign className="h-5 w-5" />
            {fromCent(claim.ticket.bounty)}
          </div>
        </CardContent>
      </Card>

      {/* Submit Form */}
      <Card>
        <CardHeader>
          <CardTitle>Your Solution</CardTitle>
          <CardDescription>
            Describe how you solved the bounty and provide any relevant links
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SubmitSolutionForm claimId={claim.id} />
        </CardContent>
      </Card>
    </div>
  );
}
