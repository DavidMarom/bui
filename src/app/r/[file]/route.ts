import { components } from "@/registry";
import { getRegistryIndex, getRegistryItem } from "@/registry/shadcn";

export function generateStaticParams() {
  return ["registry", ...components.map(({ slug }) => slug)].map((name) => ({
    file: `${name}.json`,
  }));
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/r/[file]">,
) {
  const { file } = await params;
  if (file === "registry.json") return Response.json(getRegistryIndex());

  const component = components.find(({ slug }) => `${slug}.json` === file);
  if (!component) {
    return Response.json({ error: "Component not found" }, { status: 404 });
  }
  return Response.json(getRegistryItem(component));
}
