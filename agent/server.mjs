// The back end of the site. The agent sends the talk here, and this service asks Claude. The contact form sends its message here, and it goes to the inbox. The keys stay on this machine.
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import Anthropic from "@anthropic-ai/sdk";
import { loadFacts, makeBrain } from "./brain.mjs";
import { makeMail, readMail } from "./mail.mjs";

const BODY = 24_000,
  TURNS = 20,
  MINUTE = 60_000,
  DAY = 24 * 60 * MINUTE;

/** Checks what the browser sent. Returns the talk, or null when any part of it is not as expected. */
export function readTalk(body) {
  const list = body?.messages;
  if (!Array.isArray(list) || !list.length || list.length > TURNS) return null;
  const talk = [];
  for (const [i, m] of list.entries()) {
    const role = i % 2 ? "assistant" : "user";
    const text = typeof m?.text === "string" ? m.text.trim() : "";
    if (m?.role !== role || !text || text.length > (role === "user" ? 800 : 3000)) return null;
    talk.push({ role, text });
  }
  return talk.at(-1).role === "user" ? talk : null;
}

/** Counts the questions of each visitor and of everybody together, so nobody can run up the bill. Kept in memory only. */
export function makeLimits({ minute, day, total }) {
  let seen = new Map(),
    all = 0,
    start = Date.now();
  // The addresses go after a day even when nobody comes. The timer never keeps the service alive by itself.
  setInterval(() => {
    seen = new Map();
    all = 0;
    start = Date.now();
  }, DAY).unref();
  return (who) => {
    const now = Date.now();
    if (now - start > DAY) {
      all = 0;
      seen = new Map();
      start = now;
    } else if (seen.size > 20_000) seen = new Map();
    const mine = seen.get(who) ?? { day: 0, last: [] };
    mine.last = mine.last.filter((t) => now - t < MINUTE);
    if (all >= total || mine.day >= day || mine.last.length >= minute) return false;
    mine.day++;
    mine.last.push(now);
    all++;
    seen.set(who, mine);
    return true;
  };
}

/** The address of the visitor. An IPv6 user owns a whole block, so the block counts as one visitor. */
export function visitor(req, proxied) {
  const raw =
    (proxied &&
      String(req.headers["x-forwarded-for"] ?? "")
        .split(",")
        .at(-1)
        .trim()) ||
    req.socket.remoteAddress ||
    "unknown";
  const ip = raw.replace(/^::ffff:/, "");
  if (!ip.includes(":")) return ip;
  // `::` stands for the zeros that are left out, so they are put back before the first half is taken.
  const [a, b] = ip.split("::").map((h) => (h ? h.split(":") : []));
  const full = b ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b] : a;
  return full
    .slice(0, 4)
    .map((h) => h.toLowerCase().replace(/^0+(?=.)/, ""))
    .join(":");
}

export function makeApp({
  client,
  facts,
  origins,
  proxied = false,
  limits = { minute: 8, day: 60, total: 100 },
  mail = null,
  mailLimits = { minute: 2, day: 6, total: 60 },
}) {
  const think = makeBrain(facts),
    allow = makeLimits(limits),
    allowMail = makeLimits(mailLimits);
  const open = new Map();
  // The form has its own places, so a busy agent never closes it.
  const busy = { chat: 0, mail: 0 };
  const server = createServer({ connectionsCheckingInterval: 5000 }, async (req, res) => {
    const origin = req.headers.origin,
      ok = origins.includes(origin);
    const send = (status, data) => {
      if (res.headersSent || res.destroyed) return;
      res.writeHead(status, {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
        vary: "Origin",
        ...(ok && { "access-control-allow-origin": origin }),
      });
      res.end(data === undefined ? undefined : JSON.stringify(data));
    };
    const path = (req.url ?? "").split("?")[0];
    if (path === "/health" && req.method === "GET") return send(200, { live: !!client, mail: !!mail });
    const letter = path === "/mail";
    if (path !== "/chat" && !letter) return send(404, { error: "not found" });
    if (!ok) return send(403, { error: "origin" });
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "POST",
        "access-control-allow-headers": "content-type",
        "access-control-max-age": "600",
        vary: "Origin",
      });
      return res.end();
    }
    if (req.method !== "POST") return send(405, { error: "method" });
    if (!/^application\/json\b/i.test(req.headers["content-type"] ?? "")) return send(415, { error: "type" });
    if (!(letter ? mail : client)) return send(503, { error: "no key" });
    let data;
    try {
      const parts = [];
      let size = 0;
      for await (const part of req) {
        size += part.length;
        if (size > BODY) {
          send(413, { error: "too long" });
          return req.destroy();
        }
        parts.push(part);
      }
      data = JSON.parse(Buffer.concat(parts).toString("utf8"));
    } catch {
      return send(400, { error: "body" });
    }
    const talk = letter ? readMail(data) : readTalk(data);
    if (!talk) return send(400, { error: "body" });
    const who = visitor(req, proxied),
      mine = open.get(who) ?? 0,
      room = letter ? "mail" : "chat";
    if (busy[room] >= 6 || mine >= 2) return send(503, { error: "busy" });
    if (!(letter ? allowMail : allow)(who)) return send(429, { error: "limit" });
    busy[room]++;
    open.set(who, mine + 1);
    const stop = new AbortController(),
      clock = setTimeout(() => stop.abort(), letter ? 15_000 : 40_000);
    res.on("close", () => stop.abort());
    try {
      if (letter) {
        await mail(talk, stop.signal);
        send(200, { sent: true });
      } else send(200, await think(client, talk, stop.signal));
    } catch (e) {
      // The words of the visitor are never written to the log.
      console.error(`${new Date().toISOString()} ${e?.name ?? "Error"} ${e?.status ?? ""}`);
      send(502, { error: "no answer" });
    } finally {
      clearTimeout(clock);
      busy[room]--;
      const n = open.get(who) - 1;
      if (n) open.set(who, n);
      else open.delete(who);
    }
  });
  server.requestTimeout = 15_000;
  server.headersTimeout = 10_000;
  server.maxConnections = 200;
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const env = process.env,
    number = (v, or) => (Number(v) > 0 ? Number(v) : or);
  const port = number(env.PORT, 4700),
    host = env.HOST || "127.0.0.1";
  const origins = (env.ALLOWED_ORIGINS || "http://localhost:4500,http://127.0.0.1:4500")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  const client = env.ANTHROPIC_API_KEY ? new Anthropic({ timeout: 25_000, maxRetries: 1 }) : null;
  const mail =
    env.RESEND_API_KEY && env.MAIL_TO
      ? makeMail({
          key: env.RESEND_API_KEY,
          to: env.MAIL_TO,
          from: env.MAIL_FROM || "Portfolio <onboarding@resend.dev>",
        })
      : null;
  makeApp({
    client,
    mail,
    facts: loadFacts(),
    origins,
    proxied: env.BEHIND_PROXY === "1",
    limits: {
      minute: number(env.PER_MINUTE, 8),
      day: number(env.PER_DAY, 60),
      total: number(env.TOTAL_PER_DAY, 100),
    },
  }).listen(port, host, () =>
    console.log(
      `Agent on http://${host}:${port}, ${client ? "connected to Claude" : "no Claude key yet"}, ${mail ? "mail is on" : "no mail key yet"}. See README.md`,
    ),
  );
}
