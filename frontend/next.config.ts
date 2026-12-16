import type { NextConfig } from "next";

// Builds with webpack + the WebAssembly SWC compiler (@next/swc-wasm-nodejs).
// Reason: Windows Smart App Control on the dev PC blocks Next's native SWC binary,
// and Turbopack has no WASM fallback. Tailwind runs through postcss.config.mjs.
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
