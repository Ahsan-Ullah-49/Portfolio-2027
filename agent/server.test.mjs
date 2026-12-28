import assert from "node:assert/strict";
import { after, before, mock, test } from "node:test";
import { makeMail, readMail } from "./mail.mjs";
import { makeApp, makeLimits, readTalk, visitor } from "./server.mjs";
import { readSettings } from "./settings.mjs";

const facts = "Projects: [LYNORM](https://example.test/work/lynorm/)";
const origin = "http://localhost:4500";
const asked = [];
let script = [];
const client = {
  beta: {
    messages: {
      create: async (body) => {
        asked.push(structuredClone(body));
        const next = script.shift();
        if (next instanceof Error) throw next;
        return next;
      },
    },
  },
};
const say = (text) => ({ stop_reason: "end_turn", content: [{ type: "text", text }] });
const use = (name, input) => ({
  stop_reason: "tool_use",
  content: [
    { type: "thinking", thinking: "", signature: "s" },
    { type: "tool_use", id: "t1", name, input },
  ],
});

const start = async (more = {}) => {
  const app = makeApp({
    client,
    facts,
    origins: [origin],
    limits: { minute: 1000, day: 1000, total: 1000 },
    ...more,
  });
  await new Promise((r) => app.listen(0, "127.0.0.1", r));
  return { app, url: `http://127.0.0.1:${app.address().port}` };
};
let main;
before(async () => {
  main = await start();
});
after(() => main.app.close());
const post = (url, body, headers = {}) =>
  fetch(`${url}/chat`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const hi = { messages: [{ role: "user", text: "Hello" }] };

test("answers a question and lets only the site read it", async () => {
  script = [say("Hello.")];
  const res = await post(main.url, hi);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("access-control-allow-origin"), origin);
  assert.deepEqual(await res.json(), { reply: "Hello.", acts: [] });
});
test("another website or a request without an origin is turned away", async () => {
  const n = asked.length;
  assert.equal((await post(main.url, hi, { origin: "https://evil.test" })).status, 403);
  assert.equal(
    (
      await fetch(`${main.url}/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      })
    ).status,
    403,
  );
  assert.equal(
    (await fetch(`${main.url}/chat`, { method: "OPTIONS", headers: { origin: "https://evil.test" } })).status,
    403,
  );
  assert.equal(asked.length, n);
});
test("bad input never reaches Claude", async () => {
  const n = asked.length;
  assert.equal((await post(main.url, "{oops")).status, 400);
  assert.equal((await post(main.url, "null")).status, 400);
  assert.equal((await post(main.url, hi, { "content-type": "text/plain" })).status, 415);
  assert.ok(
    [413].includes(
      await post(main.url, "x".repeat(30_000)).then(
        (r) => r.status,
        () => 413,
      ),
    ),
  );
  assert.equal((await fetch(`${main.url}/chat`, { headers: { origin } })).status, 405);
  assert.equal((await fetch(`${main.url}/.env`)).status, 404);
  assert.equal(asked.length, n);
});
test("the talk must be short, in turns, and end with the visitor", () => {
  const u = (text) => ({ role: "user", text }),
    a = (text) => ({ role: "assistant", text });
  assert.ok(readTalk({ messages: [u("a"), a("b"), u("c")] }));
  for (const bad of [
    undefined,
    {},
    { messages: [] },
    { messages: "x" },
    { messages: [a("x")] },
    { messages: [u("a"), a("b")] },
    { messages: [u("a"), u("b")] },
    { messages: [{ role: "system", text: "x" }] },
    { messages: [u("  ")] },
    { messages: [u("x".repeat(801))] },
    { messages: [u(["x"])] },
    { messages: [null] },
    { messages: Array.from({ length: 21 }, (_, i) => (i % 2 ? a("x") : u("x"))) },
  ])
    assert.equal(readTalk(bad), null);
});
test("a tool call becomes something to show, and the thinking goes back unchanged", async () => {
  script = [use("show_project", { slug: "lynorm" }), say("This is his studio.")];
  assert.deepEqual(await (await post(main.url, hi)).json(), {
    reply: "This is his studio.",
    acts: [{ kind: "project", slug: "lynorm" }],
  });
  const back = asked.at(-1).messages;
  assert.equal(back.at(-2).content[0].type, "thinking");
  assert.equal(back.at(-1).content[0].tool_use_id, "t1");
});
test("unknown projects, pages and tools are dropped", async () => {
  for (const [name, input] of [
    ["show_project", { slug: "secret" }],
    ["open_page", { page: "https://evil.test" }],
    ["open_page", null],
    ["delete_all", {}],
    ["write_message", { name: "", need: "x" }],
  ]) {
    script = [use(name, input), say("Ok.")];
    assert.deepEqual((await (await post(main.url, hi)).json()).acts, []);
    assert.equal(asked.at(-1).messages.at(-1).content[0].is_error, true);
  }
});
test("a tool loop ends, and a refusal shows no half answer", async () => {
  const n = asked.length;
  script = Array.from({ length: 9 }, () => use("show_project", { slug: "lynorm" }));
  const looped = await (await post(main.url, hi)).json();
  assert.equal(asked.length - n, 3);
  assert.equal(looped.acts.length, 3);
  script = [{ stop_reason: "refusal", content: [{ type: "text", text: "half" }] }];
  assert.doesNotMatch((await (await post(main.url, hi)).json()).reply, /half/);
});
test("an error from Claude is not shown to the visitor", async () => {
  script = [Object.assign(new Error("key sk-123 is wrong"), { status: 401 })];
  const res = await post(main.url, hi);
  assert.equal(res.status, 502);
  assert.deepEqual(await res.json(), { error: "no answer" });
});
test("limits hold for one visitor and for everybody", async () => {
  const one = makeLimits({ minute: 2, day: 9, total: 9 });
  assert.deepEqual([one("a"), one("a"), one("a"), one("b")], [true, true, false, true]);
  const all = makeLimits({ minute: 9, day: 9, total: 2 });
  assert.deepEqual([all("a"), all("b"), all("c")], [true, true, false]);
  const small = await start({ limits: { minute: 1, day: 5, total: 5 } });
  script = [say("One.")];
  assert.equal((await post(small.url, hi, { "x-forwarded-for": "1.1.1.1" })).status, 200);
  assert.equal((await post(small.url, hi, { "x-forwarded-for": "2.2.2.2" })).status, 429);
  small.app.close();
});
test("the address of the visitor comes from the proxy only when there is one", () => {
  const req = {
    headers: { "x-forwarded-for": "6.6.6.6, 9.9.9.9" },
    socket: { remoteAddress: "::ffff:10.0.0.1" },
  };
  assert.equal(visitor(req, false), "10.0.0.1");
  assert.equal(visitor(req, true), "9.9.9.9");
  assert.equal(
    visitor({ headers: {}, socket: { remoteAddress: "2001:db8:1:2:3:4:5:6" } }, false),
    "2001:db8:1:2",
  );
  const six = (a) => visitor({ headers: {}, socket: { remoteAddress: a } }, false);
  assert.equal(six("2001:db8::1:2:3:4"), six("2001:db8::9:9:9:9"));
  assert.equal(six("2001:0db8:0:0:1::"), "2001:db8:0:0");
  assert.equal(six("::1"), "0:0:0:0");
});
test("without a key it says so and asks nobody", async () => {
  const off = await start({ client: null });
  assert.equal((await post(off.url, hi)).status, 503);
  assert.deepEqual(await (await fetch(`${off.url}/health`)).json(), { live: false, mail: false });
  off.app.close();
});
test("one visitor holds at most two places, and a busy answer costs no question", async () => {
  const waiting = [];
  const slow = {
    beta: { messages: { create: () => new Promise((r) => waiting.push(() => r(say("Late.")))) } },
  };
  const one = await start({ client: slow, limits: { minute: 3, day: 3, total: 3 } });
  const first = [post(one.url, hi), post(one.url, hi)];
  while (waiting.length < 2) await new Promise((r) => setTimeout(r, 5));
  assert.equal((await post(one.url, hi)).status, 503);
  waiting.splice(0).forEach((go) => go());
  assert.deepEqual(
    (await Promise.all(first)).map((r) => r.status),
    [200, 200],
  );
  const third = post(one.url, hi);
  while (!waiting.length) await new Promise((r) => setTimeout(r, 5));
  waiting[0]();
  assert.equal((await third).status, 200);
  assert.equal((await post(one.url, hi)).status, 429);
  one.app.close();
});

const form = {
  name: "Sara",
  email: "sara@example.com",
  kind: "3D website",
  need: "I need a website for my bakery.",
};
const letter = (url, body, headers = {}) =>
  fetch(`${url}/mail`, {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...headers },
    body: JSON.stringify(body),
  });

test("the form reaches one fixed address, and an answer goes to the visitor", async () => {
  const sent = [],
    mail = makeMail({ key: "k", to: "me@example.com", from: "Site <site@example.com>" }, async (url, o) => {
      sent.push({ url, ...o, body: JSON.parse(o.body) });
      return { ok: true, status: 200 };
    });
  const { app, url } = await start({ mail });
  const res = await letter(url, { ...form, to: "other@example.com", from: "x" });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { sent: true });
  assert.deepEqual(sent[0].body.to, ["me@example.com"]);
  assert.equal(sent[0].body.reply_to, "sara@example.com");
  assert.equal(sent[0].body.html, undefined);
  assert.equal((await letter(url, form, { origin: "https://evil.test" })).status, 403);
  assert.equal((await letter(url, { ...form, site: "spam" })).status, 200);
  assert.match(sent[1].body.subject, /^\[maybe spam\]/);
  assert.equal((await letter(url, { ...form, need: "short" })).status, 400);
  app.close();
});
test("a name or an address cannot add lines or people to the mail", () => {
  assert.equal(readMail({ ...form, name: "Sara\r\nBcc: all@example.com" }).name, "Sara Bcc: all@example.com");
  for (const email of [
    "",
    "sara",
    "sara@example",
    "a@b.co, c@d.co",
    "a@b.co\nBcc: c@d.co",
    "<a@b.co>",
    ["a@b.co"],
    `${"a".repeat(400)}@b.co`,
  ])
    assert.equal(readMail({ ...form, email }), null);
  for (const bad of [
    null,
    {},
    { ...form, kind: "Other" },
    { ...form, name: "S" },
    { ...form, need: "x".repeat(3001) },
    { ...form, need: ["x"] },
  ])
    assert.equal(readMail(bad), null);
});
test("the form has its own small limit, says so without a key, and hides what the mail company said", async () => {
  const none = await start();
  assert.equal((await letter(none.url, form)).status, 503);
  none.app.close();
  const few = await start({ mail: async () => {}, mailLimits: { minute: 2, day: 6, total: 60 } });
  assert.deepEqual(
    [
      (await letter(few.url, form)).status,
      (await letter(few.url, form)).status,
      (await letter(few.url, form)).status,
    ],
    [200, 200, 429],
  );
  few.app.close();
  const down = await start({
    mail: makeMail({ key: "secret-key", to: "a@b.co", from: "x" }, async () => ({ ok: false, status: 401 })),
  });
  const res = await letter(down.url, form);
  assert.equal(res.status, 502);
  assert.deepEqual(await res.json(), { error: "no answer" });
  down.app.close();
});
test("addresses are forgotten after a day without any visit, and a cut emoji stays readable", () => {
  mock.timers.enable({ apis: ["setInterval", "Date"] });
  const allow = makeLimits({ minute: 100, day: 1, total: 100 });
  assert.equal(allow("a"), true);
  assert.equal(allow("a"), false);
  mock.timers.tick(24 * 60 * 60_000);
  assert.equal(allow("a"), true);
  mock.timers.reset();
  assert.ok(readMail({ ...form, name: `${"a".repeat(79)}\u{1F600}` }).name.isWellFormed());
});

test("answers under /api/agent too, and nowhere else", async () => {
  script = [say("Hello.")];
  const res = await fetch(`${main.url}/api/agent/chat`, {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify(hi),
  });
  assert.equal(res.status, 200);
  assert.equal((await fetch(`${main.url}/api/agent/health`)).status, 200);
  assert.equal((await fetch(`${main.url}/api/agentchat`)).status, 404);
  assert.equal((await fetch(`${main.url}/x/api/agent/health`)).status, 404);
});

test("on Vercel only the addresses of the site itself may ask", () => {
  const at = readSettings({
    VERCEL: "1",
    VERCEL_PROJECT_PRODUCTION_URL: "site.example.test",
    VERCEL_URL: "site-abc.example.test",
    NEXT_PUBLIC_SITE_URL: "https://site.example.test/",
  });
  assert.deepEqual(at.origins, ["https://site.example.test", "https://site-abc.example.test"]);
  assert.equal(at.proxied, true);
  assert.equal(readSettings({ VERCEL: "1", BEHIND_PROXY: "0" }).proxied, false);
  const home = readSettings({});
  assert.deepEqual(home.origins, ["http://localhost:4500", "http://127.0.0.1:4500"]);
  assert.equal(home.proxied, false);
  assert.equal(home.host, "127.0.0.1");
  assert.deepEqual(readSettings({ ALLOWED_ORIGINS: "https://a.example.test" }).origins, [
    "https://a.example.test",
  ]);
});
