import { redirect } from "next/navigation";
import { Heading } from "@/components/heading";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { HunterOnboardingForm } from "@/features/hunter/components/hunter-onboarding-form";
import { getHunterProfile } from "@/features/hunter/queries/get-hunter-profile";
import { hunterDashboardPath } from "@/paths";

export default async function HunterProfileSetupPage() {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  // If user already has a hunter profile, redirect to dashboard
  const existingProfile = await getHunterProfile(user.id);
  if (existingProfile) {
    redirect(hunterDashboardPath());
  }

  return (
    <div className="w-full max-w-lg">
      <Card>
        <CardHeader>
          <Heading
            title="Become a Bounty Hunter"
            description="Set up your hunter profile to start claiming bounties"
          />
          <CardDescription>
            Complete your profile to browse and claim bounties from
            organizations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HunterOnboardingForm />
        </CardContent>
      </Card>
    </div>
  );
}
