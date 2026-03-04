import "./globals.css";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import {NuqsAdapter} from "nuqs/adapters/next/app";
import {ReactQueryProvider} from "@/app/_providers/react-query/react-query-provider";
import {MobileSidebar} from "@/components/mobile-sidebar";
import {MobileSidebarProvider} from "@/components/mobile-sidebar-context";
import {ThemeProvider} from "@/components/theme/theme-provider";
import {Toaster} from "@/components/ui/sonner";


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ClaimStack",
  description: "Multi-tenant task management with bounty incentives",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html suppressHydrationWarning lang="en">
    <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
    <NuqsAdapter>
      <ThemeProvider>
        <ReactQueryProvider>
          <MobileSidebarProvider>
            {children}
            <MobileSidebar />
            <Toaster expand/>
          </MobileSidebarProvider>
        </ReactQueryProvider>
      </ThemeProvider>
    </NuqsAdapter>
    </body>
    </html>
  );
}
