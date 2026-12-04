import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";
import { resolveSiteUrl } from "@/lib/config/env";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
  weight: ["500", "600", "700"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  weight: ["400", "500", "600"],
});

const siteUrl = resolveSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "REDDEx Pulse — The Pulse of the Cyber World",
    template: "%s | REDDEx Pulse",
  },
  description:
    "Verified cybersecurity news, vulnerability monitoring, threat intelligence, and dual-mode technical analysis delivered autonomously with primary source attribution.",
  applicationName: "REDDEx Pulse",
  alternates: {
    types: {
      "application/rss+xml": `${siteUrl}/rss.xml`,
    },
  },
  openGraph: {
    type: "website",
    siteName: "REDDEx Pulse",
    title: "REDDEx Pulse — The Pulse of the Cyber World",
    description:
      "Verified cybersecurity news, emerging threats, vulnerabilities, and structured intelligence from around the world.",
  },
  twitter: {
    card: "summary_large_image",
    title: "REDDEx Pulse — The Pulse of the Cyber World",
    description:
      "Verified cybersecurity news, vulnerabilities, and threat intelligence.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#080B0D",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="min-h-screen bg-[#080B0D] text-[#F4F7F8] antialiased selection:bg-[#B6FF56]/25 selection:text-[#F4F7F8]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-[#B6FF56] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#080B0D]"
        >
          Skip to main content
        </a>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
