import fs from "node:fs/promises";
import path from "node:path";
import type { NextRequest } from "next/server";
import { compile } from "tailwindcss";
import { getComponent } from "@/registry";
import { getSource } from "@/registry/source";

/**
 * Compiles the Tailwind classes that someone types in the controls. The site's
 * own CSS has only the classes in its code. The component's classes are
 * compiled too, so that the order, and so which class wins, is the same as in
 * a developer's project.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/components/[slug]/classes">,
) {
  const add = request.nextUrl.searchParams.get("add") ?? "";
  const component = getComponent((await params).slug);
  if (!component) return new Response("Component not found", { status: 404 });
  if (add.length > 2000) return new Response("Too long", { status: 414 });

  const theme = await fs.readFile(
    path.join(process.cwd(), "node_modules/tailwindcss/theme.css"),
    "utf8",
  );
  const { build } = await compile(`
    @layer theme, base, components, utilities;
    @layer theme { ${theme} }
    @layer utilities { :where([data-preview]) { @tailwind utilities; } }
  `);
  const css = build(`${getSource(component)} ${add}`.split(/[\s"'`]+/));

  return new Response(css, {
    headers: { "Content-Type": "text/css; charset=utf-8" },
  });
}
