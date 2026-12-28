import fs from "node:fs";
import path from "node:path";
import type { ComponentEntry } from "./types";

/** Reads the component's file, so the code shown and downloaded is the code previewed. */
export function getSource(component: ComponentEntry) {
  return fs.readFileSync(
    path.join(process.cwd(), "src/components/ui", component.file),
    "utf8",
  );
}
