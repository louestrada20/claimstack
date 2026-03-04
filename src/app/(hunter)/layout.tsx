import { redirect } from "next/navigation";
import { Footer } from "@/app/_navigation/footer";
import { UnifiedSideBar } from "@/app/_navigation/sidebar/components/unified-sidebar";
import { Header } from "@/components/header";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getHunterProfile } from "@/features/hunter/queries/get-hunter-profile";
import { hunterProfileSetupPath } from "@/paths";

export default async function HunterLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { user } = await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  // Check if user has a hunter profile
  const hunterProfile = await getHunterProfile(user.id);

  // If no hunter profile, redirect to setup (except if already on setup page)
  if (!hunterProfile) {
    redirect(hunterProfileSetupPath());
  }

  return (
    <>
      <Header />
      <div className="flex h-screen overflow-hidden border-collapse">
        <UnifiedSideBar />
        <main className="min-h-screen flex-1 overflow-y-auto overflow-x-hidden pt-24 pb-16 px-3 sm:px-6 lg:px-8 bg-secondary/20 flex flex-col">
          {children}
        </main>
      </div>
      <Footer />
    </>
  );
}
