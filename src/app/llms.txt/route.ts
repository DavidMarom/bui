import { getCatalogMarkdown, markdownResponse } from "@/registry/markdown";

export function GET() {
  return markdownResponse(getCatalogMarkdown(), "/");
}
