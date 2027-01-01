import type { ReactNode } from "react";
import { navItems } from "@/registry";
import { Sidebar } from "./sidebar";

/** The sidebar and content area of every page except the home page. */
export function CatalogShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[16rem_minmax(0,1fr)]">
      <Sidebar items={navItems} />
      <main id="content" className="px-5 py-10 sm:px-10 lg:py-14">
        {children}
      </main>
    </div>
  );
}
