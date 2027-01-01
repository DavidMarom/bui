import type { Metadata, Viewport } from "next";
import { Geist_Mono, Playpen_Sans } from "next/font/google";
import { siteDescription, siteName, siteUrl } from "@/registry/site";
import { splashScreens } from "./splash-screens";
import "./globals.css";

const playpenSans = Playpen_Sans({
  variable: "--font-playpen-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteName}: React components with playful motion`,
    template: `%s | ${siteName}`,
  },
  description: siteDescription,
  applicationName: siteName,
  // "./" is the address of the page itself.
  openGraph: { type: "website", siteName, locale: "en_US", url: "./" },
  twitter: { card: "summary_large_image" },
  appleWebApp: {
    title: "Bubble UI",
    startupImage: splashScreens.map(({ url, media }) => ({ url, media })),
  },
};

export const viewport: Viewport = {
  themeColor: "#eeeeee",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${playpenSans.variable} ${geistMono.variable} antialiased`}
    >
      <body className="min-h-dvh">
        <a
          href="#content"
          className="fixed top-3 left-3 z-10 -translate-y-20 rounded-full bg-accent px-4 py-2 text-on-accent focus:translate-y-0"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
