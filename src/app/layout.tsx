import type { Metadata, Viewport } from "next";
import { Geist_Mono, Playpen_Sans } from "next/font/google";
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
  title: { default: "BUI components", template: "%s | BUI" },
  description: "React components with playful, physical motion. Try them, then take the code.",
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
