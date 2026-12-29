import type { Metadata } from "next";
import { Geist_Mono, Shantell_Sans } from "next/font/google";
import { Sidebar } from "@/components/catalog/sidebar";
import { navItems } from "@/registry";
import "./globals.css";

const shantellSans = Shantell_Sans({
  variable: "--font-shantell-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "BUI components", template: "%s | BUI" },
  description: "A catalog of UI components to preview and download.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${shantellSans.variable} ${geistMono.variable} antialiased`}
    >
      <body className="min-h-dvh md:grid md:grid-cols-[16rem_minmax(0,1fr)]">
        <a
          href="#content"
          className="fixed top-3 left-3 z-10 -translate-y-20 rounded-full bg-accent px-4 py-2 text-on-accent focus:translate-y-0"
        >
          Skip to content
        </a>
        <Sidebar items={navItems} />
        <main id="content" className="px-5 py-10 sm:px-10 lg:py-14">
          {children}
        </main>
      </body>
    </html>
  );
}
