import assert from "node:assert/strict";
import { after, before, mock, test } from "node:test";
import { hide } from "./brain.mjs";
import { makeGemini } from "./gemini.mjs";
import { cut, makeLibrary } from "./library.mjs";
import { calendar, makeMail, readMail, when } from "./mail.mjs";
import { makeApp, makeLimits, readTalk, visitor } from "./server.mjs";
import { readSettings } from "./settings.mjs";
import { makeWhatsApp } from "./whatsapp.mjs";

const facts = `# Ahsan

## Projects

- [LYNORM](https://example.test/work/lynorm/): his own studio, with 3D on the first screen.

## Questions

### How much does a website cost?

He gives the price after he hears what is needed.

### Where did he learn?

At Bano Qabil.`;
const origin = "http://localhost:4500";
const asked = [];
let script = [];
/** A pretend Gemini. It gives back the next line of the script. */
const ask = async (question) => {
  asked.push(structuredClone(question));
  const next = script.shift();
  if (next instanceof Error) throw next;
  return next;
};
const say = (text) => ({ model: "m1", steps: [{ type: "model_output", content: [{ type: "text", text }] }] });
const use = (name, args) => ({
  model: "m1",
  steps: [
    { type: "thought", signature: "s", summary: [] },
    { type: "function_call", id: "t1", name, arguments: args },
  ],
});

const start = async (more = {}) => {
  const app = makeApp({
    ask,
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
test("bad input never reaches Gemini", async () => {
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
test("a tool call becomes something to show, and the thoughts go back unchanged to the same model", async () => {
  script = [use("show_project", { slug: "lynorm" }), say("This is his studio.")];
  assert.deepEqual(await (await post(main.url, hi)).json(), {
    reply: "This is his studio.",
    acts: [{ kind: "project", slug: "lynorm" }],
  });
  const { input, model } = asked.at(-1);
  assert.deepEqual(input.at(-3), { type: "thought", signature: "s", summary: [] });
  assert.equal(input.at(-1).call_id, "t1");
  assert.equal(model, "m1");
});
test("it looks a thing up in the library before it answers", async () => {
  script = [use("look_up", { words: "website price" }), say("Ask him.")];
  assert.equal((await (await post(main.url, hi)).json()).reply, "Ask him.");
  assert.match(asked.at(-1).input.at(-1).result[0].text, /He gives the price/);
  // The first search happens without the model.
  script = [say("At Bano Qabil.")];
  await post(main.url, { messages: [{ role: "user", text: "Where did Ahsan study?" }] });
  assert.match(asked.at(-1).system, /<found>[\s\S]*At Bano Qabil/);
});
test("the library cuts at headings and ranks the right part first", () => {
  assert.equal(cut(facts)[0].name, "Projects");
  const lib = makeLibrary(facts);
  assert.match(lib.find("kitne paise lagte hain website ke")[0], /He gives the price/);
  assert.match(lib.find("Show me the studio")[0], /LYNORM/);
  assert.deepEqual(lib.find("zebra"), []);
  assert.deepEqual(lib.find(""), []);
});
test("a call, a game and a move become acts", async () => {
  for (const [name, input, act] of [
    ["book_call", { about: "A shop" }, { kind: "call", about: "A shop" }],
    ["play", { game: "chess" }, { kind: "game", game: "chess" }],
    ["move", { move: "dance" }, { kind: "move", move: "dance" }],
    [
      "write_message",
      { need: "A site for my shop" },
      { kind: "message", name: "", need: "A site for my shop" },
    ],
  ]) {
    script = [use(name, input), say("Ok.")];
    assert.deepEqual((await (await post(main.url, hi)).json()).acts, [act]);
  }
});
test("unknown projects, pages and tools are dropped", async () => {
  for (const [name, input] of [
    ["show_project", { slug: "secret" }],
    ["open_page", { page: "https://evil.test" }],
    ["open_page", null],
    ["delete_all", {}],
    ["play", { game: "poker" }],
    ["write_message", { need: " " }],
    ["write_message", { need: ["x"] }],
  ]) {
    script = [use(name, input), say("Ok.")];
    assert.deepEqual((await (await post(main.url, hi)).json()).acts, []);
    assert.equal(asked.at(-1).input.at(-1).result[0].text, "That is not available.");
  }
});
test("one round of searches is short, and every call gets an answer", async () => {
  const many = use("look_up", { words: "website price" }),
    call = many.steps.pop();
  many.steps.push(...Array.from({ length: 20 }, (_, i) => ({ ...call, id: `t${i}` })));
  script = [many, say("Done.")];
  assert.equal((await (await post(main.url, hi)).json()).reply, "Done.");
  const results = asked.at(-1).input.filter((s) => s.type === "function_result");
  assert.equal(results.length, 20);
  assert.equal(results.filter((s) => s.result[0].text === "Enough for now.").length, 17);
});
test("private details stay out of the request to Google", async () => {
  script = [say("Write it on the card.")];
  await post(main.url, {
    messages: [
      { role: "user", text: "I am at sara@example.com" },
      { role: "assistant", text: "Hello." },
      { role: "user", text: "or call +92 (300) 123-4567, or 0300 1234567" },
    ],
  });
  assert.doesNotMatch(JSON.stringify(asked.at(-1)), /sara@|1234567|123-4567/);
  assert.equal(
    hide("My number is \u06F0\u06F3\u06F0\u06F0 \u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7"),
    "My number is [hidden]",
  );
  assert.equal(
    hide("We have 12 rooms, open since 2019, budget 50000"),
    "We have 12 rooms, open since 2019, budget 50000",
  );
});
test("a tool loop ends, and a blocked question gets a polite answer", async () => {
  const n = asked.length;
  script = Array.from({ length: 9 }, () => use("look_up", { words: "x" }));
  const looped = await (await post(main.url, hi)).json();
  assert.equal(asked.length - n, 4);
  assert.match(looped.reply, /do not have an answer/);
  script = [{ steps: [], blocked: true }];
  assert.match((await (await post(main.url, hi)).json()).reply, /cannot help with that/);
});
test("signs of formatting and long dashes are taken out", async () => {
  script = [say("**Yes** \u2014 he can.\n- One\n# Two")];
  assert.equal((await (await post(main.url, hi)).json()).reply, "Yes, he can.\nOne\nTwo");
});
test("visitors from Europe get the prepared answers while the key is a free one", async () => {
  const from = { "x-vercel-ip-country": "DE" };
  const free = await start({ proxied: true }),
    paid = await start({ proxied: true, paid: true });
  assert.equal((await post(free.url, hi, from)).status, 451);
  script = [say("One."), say("Two.")];
  assert.equal((await post(free.url, hi, { "x-vercel-ip-country": "PK" })).status, 200);
  assert.equal((await post(paid.url, hi, from)).status, 200);
  free.app.close();
  paid.app.close();
});
test("Gemini: the key goes in a header, nothing is stored, and the next model helps when one is used up", async () => {
  const sent = [];
  const line = (answers) =>
    makeGemini({ key: "secret", models: ["a", "b"] }, async (url, o) => {
      sent.push({ url, ...o, body: JSON.parse(o.body) });
      const [status, data] = answers.shift();
      return { ok: status === 200, status, json: async () => data };
    });
  const good = [200, { status: "completed", steps: [] }],
    full = [429, { error: { code: "resource_exhausted" } }];
  assert.equal((await line([full, good])({ system: "s", tools: [], input: [] })).model, "b");
  assert.equal(sent[0].headers["x-goog-api-key"], "secret");
  assert.doesNotMatch(sent[0].url + JSON.stringify(sent[0].body), /secret/);
  assert.equal(sent[0].body.store, false);
  // In the middle of an answer the model must not change.
  await assert.rejects(line([full, good])({ system: "s", tools: [], input: [], model: "a" }), {
    status: 429,
  });
  await assert.rejects(line([[401, {}], good])({ system: "s", tools: [], input: [] }), { status: 401 });
  await assert.rejects(line([[200, null]])({ system: "s", tools: [], input: [], model: "a" }));
  const no = await line([[400, { error: { code: "safety" } }]])({ system: "s", tools: [], input: [] });
  assert.equal(no.blocked, true);
});
test("an error from Gemini is not shown to the visitor", async () => {
  script = [Object.assign(new Error("key abc-123 is wrong"), { status: 401 })];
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
  const off = await start({ ask: null });
  assert.equal((await post(off.url, hi)).status, 503);
  assert.deepEqual(await (await fetch(`${off.url}/health`)).json(), { live: false, mail: false });
  off.app.close();
});
test("one visitor holds at most two places, and a busy answer costs no question", async () => {
  const waiting = [];
  const slow = () => new Promise((r) => waiting.push(() => r(say("Late."))));
  const one = await start({ ask: slow, limits: { minute: 3, day: 3, total: 3 } });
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
const soon = (days) => new Date(Date.now() + days * 864e5).toISOString();
const call = {
  name: "Sara",
  contact: "0300 1234567",
  kind: "A call",
  at: soon(2),
  zone: "America/New_York",
  need: "",
};
test("a call request has a real time, and it comes with a file for the calendar", async () => {
  const sent = [],
    phone = [],
    mail = makeMail({ key: "k", to: "me@example.com", from: "x" }, async (_, o) => {
      sent.push(JSON.parse(o.body));
      return { ok: true };
    }),
    alert = makeWhatsApp({ token: "t", from: "1", to: "92", template: "new_message" }, async (url, o) => {
      phone.push({ url, body: JSON.parse(o.body) });
      return { ok: false, status: 400 };
    });
  const { app, url } = await start({ mail, alert });
  // The phone message fails here, and the visitor must not notice it.
  assert.equal((await letter(url, call)).status, 200);
  assert.match(sent[0].text, /your time in Pakistan[\s\S]*America\/New_York/);
  assert.equal(sent[0].reply_to, undefined);
  const file = Buffer.from(sent[0].attachments[0].content, "base64").toString();
  assert.match(file, /^BEGIN:VCALENDAR\r\n[\s\S]*END:VCALENDAR\r\n$/);
  assert.ok(file.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
  const values = phone[0].body.template.components[0].parameters.map((p) => p.text);
  assert.equal(values[0], "Sara");
  assert.equal(values[2], "0300 1234567");
  assert.ok(values.every((v) => v && !/[\n\t]| {2}/.test(v)));
  app.close();
  for (const bad of [
    { at: soon(-1) },
    { at: soon(90) },
    { at: "tomorrow" },
    { at: 5 },
    { zone: "Moon/Base" },
    { zone: undefined },
    { contact: "12" },
    { contact: "" },
  ])
    assert.equal(readMail({ ...call, ...bad }), null, JSON.stringify(bad));
});
test("the calendar file cannot be broken by a name, and times are right for each place", () => {
  const file = calendar(readMail({ ...call, name: "Sara; X, Y\nEND:VEVENT", need: "a\nEND:VCALENDAR" }));
  assert.equal(file.match(/^END:VEVENT/gm).length, 1);
  assert.equal(file.match(/^END:VCALENDAR/gm).length, 1);
  const bare = calendar(readMail({ ...call, need: "a\rEND:VEVENT\rBEGIN:VEVENT\u2028b" }));
  assert.doesNotMatch(bare.replaceAll("\r\n", ""), /[\r\n\u2028]/);
  assert.match(when(new Date("2027-01-05T10:00:00Z"), "Asia/Karachi"), /5 January 2027.*3:00/);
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
