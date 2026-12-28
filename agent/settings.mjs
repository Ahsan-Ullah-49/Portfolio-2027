/** Reads the settings from the environment. On Vercel the addresses of the site are known, so they need not be written down. */
export function readSettings(env) {
  const number = (v, or) => (Number(v) > 0 ? Number(v) : or),
    vercel = !!env.VERCEL,
    list = (v) =>
      (v ?? "")
        .split(",")
        .map((o) => o.trim().replace(/\/$/, ""))
        .filter(Boolean);
  const own = vercel
    ? [env.VERCEL_PROJECT_PRODUCTION_URL, env.VERCEL_BRANCH_URL, env.VERCEL_URL]
        .filter(Boolean)
        .map((host) => `https://${host}`)
    : ["http://localhost:4500", "http://127.0.0.1:4500"];
  const named = list(env.ALLOWED_ORIGINS),
    site = list(env.NEXT_PUBLIC_SITE_URL);
  return {
    port: number(env.PORT, 4700),
    host: env.HOST || (vercel ? "0.0.0.0" : "127.0.0.1"),
    origins: [...new Set(vercel ? [...own, ...site, ...named] : named.length ? named : own)],
    // Vercel writes the address of the visitor itself and throws away what the visitor sent.
    proxied: env.BEHIND_PROXY ? env.BEHIND_PROXY === "1" : vercel,
    limits: {
      minute: number(env.PER_MINUTE, 8),
      day: number(env.PER_DAY, 60),
      total: number(env.TOTAL_PER_DAY, 100),
    },
  };
}
