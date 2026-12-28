import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

/** On Vercel the site knows its own address, and the back end of this repository answers under `/api/agent`. The site uses only the parts that have a key. The keys themselves never go into the site. */
const vercel = () => {
  const { VERCEL_PROJECT_PRODUCTION_URL: host, ...env } = process.env;
  if (!env.VERCEL) return {};
  return {
    ...(host && !env.NEXT_PUBLIC_SITE_URL && { NEXT_PUBLIC_SITE_URL: `https://${host}` }),
    ...(env.ANTHROPIC_API_KEY && !env.NEXT_PUBLIC_AGENT_URL && { NEXT_PUBLIC_AGENT_URL: "/api/agent" }),
    ...(env.RESEND_API_KEY &&
      env.MAIL_TO &&
      !env.NEXT_PUBLIC_MAIL_URL && { NEXT_PUBLIC_MAIL_URL: "/api/agent" }),
  };
};

/** Static export: the `out` folder can be uploaded to any host, Hostinger and Vercel included. */
const config = (phase: string): NextConfig => ({
  output: "export",
  env: vercel(),
  trailingSlash: true,
  agentRules: false,
  // `.dev.tsx` pages exist only on the development server, never in an export.
  pageExtensions: phase === PHASE_DEVELOPMENT_SERVER ? ["tsx", "ts", "dev.tsx"] : ["tsx", "ts"],
  images: { unoptimized: true },
  turbopack: { root: import.meta.dirname },
});
export default config;
