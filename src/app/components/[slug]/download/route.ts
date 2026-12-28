import { components, getComponent } from "@/registry";
import { getSource } from "@/registry/source";

export function generateStaticParams() {
  return components.map(({ slug }) => ({ slug }));
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/components/[slug]/download">,
) {
  const component = getComponent((await params).slug);
  if (!component) {
    return new Response("Component not found", { status: 404 });
  }

  return new Response(getSource(component), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${component.file}"`,
    },
  });
}
