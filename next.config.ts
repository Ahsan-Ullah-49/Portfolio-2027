import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

/** Static export: the `out` folder can be uploaded to any host, Hostinger and Vercel included. */
const config = (phase: string): NextConfig => ({
  output: "export",
  trailingSlash: true,
  agentRules: false,
  // `.dev.tsx` pages exist only on the development server, never in an export.
  pageExtensions: phase === PHASE_DEVELOPMENT_SERVER ? ["tsx", "ts", "dev.tsx"] : ["tsx", "ts"],
  images: { unoptimized: true },
  turbopack: { root: import.meta.dirname },
});
export default config;
