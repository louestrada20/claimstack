import type { Metadata } from "next"
import { CTASection } from "@/app/_landing/cta-section"
import { FeaturesSection } from "@/app/_landing/features-section"
import { HeroSection } from "@/app/_landing/hero-section"
import { StatsSection } from "@/app/_landing/stats-section"
import { TechStackSection } from "@/app/_landing/tech-stack-section"

// Landing page needs database access for stats, so it must be dynamic
export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "TktDash - Task Management With Built-In Rewards",
  description:
    "Multi-tenant task management with bounty incentives. Organize tickets, reward resolution, and collaborate across teams. Built with Next.js, TypeScript, and Stripe.",
  keywords: ["task management", "ticket tracking", "bounty system", "team collaboration", "saas", "project management"],
  openGraph: {
    title: "TktDash - Task Management With Built-In Rewards",
    description: "Organize tickets, reward resolution, and collaborate across teams.",
    type: "website",
    siteName: "TktDash",
  },
  twitter: {
    card: "summary_large_image",
    title: "TktDash",
    description: "Task management with built-in rewards for teams that ship.",
  },
}

export default function LandingPage() {
  return (
    <div className="flex flex-col">
      <HeroSection />
      <StatsSection />
      <FeaturesSection />
      <TechStackSection />
      <CTASection />

      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "TktDash",
            applicationCategory: "BusinessApplication",
            description: "Multi-tenant task management with bounty incentives for teams",
            operatingSystem: "Web",
            offers: {
              "@type": "Offer",
              price: "0",
              priceCurrency: "USD",
            },
          }),
        }}
      />
    </div>
  )
}

