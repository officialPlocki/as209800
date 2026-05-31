import { copyFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const src = join(root, "node_modules", "world-atlas", "countries-110m.json");
const destDir = join(root, "public", "world");
const dest = join(destDir, "countries-110m.json");

if (!existsSync(src)) {
  console.warn(
    "[sync-world-atlas] skip: world-atlas not installed yet (countries-110m.json missing)"
  );
  process.exit(0);
}

mkdirSync(destDir, { recursive: true });
copyFileSync(src, dest);
console.log("[sync-world-atlas] public/world/countries-110m.json updated");
