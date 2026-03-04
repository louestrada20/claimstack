import { Heading } from "@/components/heading";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { HunterProfileEditForm } from "@/features/hunter/components/hunter-profile-edit-form";
import { getHunterProfile } from "@/features/hunter/queries/get-hunter-profile";

export default async function HunterProfilePage() {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  const hunterProfile = await getHunterProfile(user.id);

  if (!hunterProfile) {
    return null; // Layout handles redirect
  }

  return (
    <div className="flex-1 flex flex-col gap-y-8">
      <Heading title="Hunter Profile" description="Manage your hunter profile" />

      <Card className="max-w-2xl">
        <CardHeader>
          <h3 className="text-lg font-medium">Profile Information</h3>
        </CardHeader>
        <CardContent>
          <HunterProfileEditForm hunterProfile={hunterProfile} />
        </CardContent>
      </Card>
    </div>
  );
}
