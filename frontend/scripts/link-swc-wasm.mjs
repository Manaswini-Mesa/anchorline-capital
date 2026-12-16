// Copies @next/swc-wasm-nodejs to node_modules/next/wasm/@next/swc-wasm-nodejs,
// the folder Next.js loads its WASM compiler fallback from.
// Why: Windows Smart App Control blocks Next's native SWC binary, and Next's own
// on-demand WASM download fails on Windows ("spawn npm ENOENT"). Harmless elsewhere.
import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let src;
try {
  src = dirname(require.resolve("@next/swc-wasm-nodejs/package.json"));
} catch {
  console.log("[link-swc-wasm] @next/swc-wasm-nodejs not installed - skipping");
  process.exit(0);
}
const nextDir = dirname(require.resolve("next/package.json"));
const dest = join(nextDir, "wasm", "@next", "swc-wasm-nodejs");
mkdirSync(dest, { recursive: true });
cpSync(src, dest, { recursive: true });
console.log(`[link-swc-wasm] WASM SWC ready (${existsSync(join(dest, "wasm.js")) ? "ok" : "missing wasm.js"})`);
