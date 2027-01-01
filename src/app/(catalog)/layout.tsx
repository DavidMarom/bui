import { CatalogShell } from "@/components/catalog/catalog-shell";

export default function CatalogLayout({ children }: LayoutProps<"/">) {
  return <CatalogShell>{children}</CatalogShell>;
}
