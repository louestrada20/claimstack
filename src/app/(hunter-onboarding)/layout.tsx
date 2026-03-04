import { Footer } from "@/app/_navigation/footer";
import { Header } from "@/components/header";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";

export default async function HunterOnboardingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Only require auth, not hunter profile (this is the onboarding flow)
  await getAuthOrRedirect({
    checkOrganization: false,
    checkActiveOrganization: false,
  });

  return (
    <>
      <Header />
      <main className="min-h-screen flex-1 overflow-y-auto overflow-x-hidden pt-24 pb-16 px-3 sm:px-6 lg:px-8 bg-secondary/20 flex flex-col">
        <div className="flex-1 flex flex-col items-center justify-center">
          {children}
        </div>
      </main>
      <Footer />
    </>
  );
}
