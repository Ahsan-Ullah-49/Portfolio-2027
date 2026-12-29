// The back end of the site. The agent sends the talk here, and this service asks Gemini. The contact form and the cards of the agent send their messages here, and they go to Ahsan. The keys stay on this machine.
import { createServer } from "node:http";
import { makeBrain } from "./brain.mjs";
import { readMail } from "./mail.mjs";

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

/** Google allows its free service only for visitors outside of these countries: the European Economic Area, Switzerland and the United Kingdom. */
const PAID_ONLY = new Set(
  "AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH GB".split(
    " ",
  ),
);

/** The words of the visitor are never written to the log. */
const note = (e) =>
  console.error(`${new Date().toISOString()} ${e?.name ?? "Error"} ${e?.status ?? ""} ${e?.code ?? ""}`);

export function makeApp({
  ask,
  facts,
  paid = false,
  origins,
  proxied = false,
  limits = { minute: 8, day: 60, total: 100 },
  mail = null,
  alert = null,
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
    // On Vercel the service lives under the address of the site, and it gets the whole path.
    const path = (req.url ?? "").split("?")[0].replace(/^\/api\/agent(?=\/)/, "");
    if (path === "/health" && req.method === "GET") return send(200, { live: !!ask, mail: !!mail });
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
    if (!(letter ? mail : ask)) return send(503, { error: "no key" });
    // Only Vercel's own header counts. The site then answers with its prepared texts.
    if (!letter && !paid && proxied && PAID_ONLY.has(String(req.headers["x-vercel-ip-country"] ?? "")))
      return send(451, { error: "region" });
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
      clock = setTimeout(() => stop.abort(), letter ? 15_000 : 35_000);
    res.on("close", () => stop.abort());
    try {
      if (letter) {
        // The mail is the one that counts. The message on the phone only says that it is there.
        // Spam gets a mark in the mail and no message, because messages can cost money.
        const phone = talk.odd ? null : alert?.(talk, stop.signal).catch((e) => note(e));
        await mail(talk, stop.signal);
        await phone;
        send(200, { sent: true });
      } else send(200, await think(ask, talk, stop.signal));
    } catch (e) {
      note(e);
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
