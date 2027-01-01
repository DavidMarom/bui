import { components, getComponent } from "@/registry";
import { getComponentMarkdown, markdownResponse } from "@/registry/markdown";

export function generateStaticParams() {
  return components.map(({ slug }) => ({ slug }));
}

/** Also served at /components/<slug>.md: see the rewrites in next.config.ts. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/components/[slug]/markdown">,
) {
  const component = getComponent((await params).slug);
  if (!component) {
    return new Response("Component not found", { status: 404 });
  }
  return markdownResponse(
    getComponentMarkdown(component),
    `/components/${component.slug}`,
  );
}
