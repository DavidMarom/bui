import { CatalogShell } from "@/components/catalog/catalog-shell";
import NotFoundMessage from "./(catalog)/not-found";

/** For addresses outside the catalog, which don't get its layout. */
export default function NotFound() {
  return (
    <CatalogShell>
      <NotFoundMessage />
    </CatalogShell>
  );
}
