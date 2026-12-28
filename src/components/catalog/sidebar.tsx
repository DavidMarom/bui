"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import type { NavItem } from "@/registry/types";
import { CloseIcon, MenuIcon } from "./icons";

export function Sidebar({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const matches = items.filter((item) =>
    item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const groups = Map.groupBy(matches, (item) => item.category);
  const close = () => setOpen(false);

  return (
    <header className="bg-rail text-rail-foreground md:sticky md:top-0 md:h-dvh md:overflow-y-auto">
      <div className="flex h-16 items-center justify-between pr-3 pl-6">
        <Link
          href="/"
          onClick={close}
          className="text-xl font-bold tracking-tight focus-visible:outline-rail-selected"
        >
          BUI
        </Link>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="catalog-nav"
          onClick={() => setOpen(!open)}
          className="grid size-11 place-items-center rounded-full hover:bg-rail-raised focus-visible:outline-rail-selected md:hidden"
        >
          {open ? <CloseIcon /> : <MenuIcon />}
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        </button>
      </div>

      <div
        id="catalog-nav"
        className={`${open ? "block" : "hidden"} px-3 pb-6 md:block`}
      >
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Find a component"
          placeholder="Find a component"
          className="h-10 w-full rounded-full bg-background px-4 text-sm placeholder:text-rail-muted focus-visible:outline-rail-selected"
        />
        <nav aria-label="Components" className="mt-5 flex flex-col gap-6">
          {!query && <NavLink href="/" label="All components" onClick={close} />}
          {[...groups].map(([category, group]) => (
            <div key={category}>
              <h2 className="px-4 pb-2 text-sm font-bold text-rail-muted">{category}</h2>
              <ul className="flex flex-col gap-1">
                {group.map((item) => (
                  <li key={item.slug}>
                    <NavLink
                      href={`/components/${item.slug}`}
                      label={item.name}
                      nested
                      onClick={close}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {matches.length === 0 && (
            <p className="px-4 text-sm text-rail-muted">
              No component matches “{query}”.
            </p>
          )}
        </nav>
      </div>
    </header>
  );
}

type NavLinkProps = {
  href: string;
  label: string;
  /** Indents the label, for a link under a category title. */
  nested?: boolean;
  onClick: () => void;
};

/** The pathname is unknown while prerendering some routes, so the link shows unselected until then. */
function NavLink(props: NavLinkProps) {
  return (
    <Suspense fallback={<NavLinkView {...props} current={false} />}>
      <CurrentNavLink {...props} />
    </Suspense>
  );
}

function CurrentNavLink(props: NavLinkProps) {
  return <NavLinkView {...props} current={usePathname() === props.href} />;
}

function NavLinkView({
  href,
  label,
  nested,
  onClick,
  current,
}: NavLinkProps & { current: boolean }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={current ? "page" : undefined}
      className={`${nested ? "pl-8" : "pl-4"} flex h-9 items-center pr-4 text-sm transition-colors not-aria-[current=page]:hover:bg-rail-raised focus-visible:outline-rail-selected aria-[current=page]:bg-rail-selected aria-[current=page]:font-medium aria-[current=page]:text-rail-on-selected`}
    >
      {label}
    </Link>
  );
}
