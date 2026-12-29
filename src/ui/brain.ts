import {
  brief,
  gameNames,
  moveNames,
  opening,
  pageNames,
  questions,
  skills,
  START,
  topics,
  type Act,
  type Answer,
} from "@/data/agent";

export type Line = { who: "me" | "you"; text: string; chips?: string[]; acts?: Act[] };
const clean = (url = "") => url.replace(/\/$/, "");
const CHAT = clean(process.env.NEXT_PUBLIC_AGENT_URL);
// The form can be online before the agent is.
const MAIL = clean(process.env.NEXT_PUBLIC_MAIL_URL || process.env.NEXT_PUBLIC_AGENT_URL);
/** True when messages can go out from the page itself. */
export const hasMail = !!MAIL;
/** True when the site was built with the address of the agent. */
export const hasServer = !!CHAT;

const plain = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}./\s]/gu, " ")
    .replace(/[./](?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
/** One wrong, missing or extra letter is still the same word. */
function near(a: string, b: string) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return (
    x.slice(1) === y.slice(1) ||
    x === y.slice(1) ||
    x.slice(1) === y ||
    (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
  );
}

/** Cuts a text without leaving half of an emoji at the end. */
export const cut = (t: string, max: number) => t.slice(0, max).replace(/[\uD800-\uDBFF]$/, "");

/** Finds the prepared answer that fits best, or null. */
export function find(question: string) {
  const text = ` ${plain(question)} `,
    words = text.trim().split(" ");
  let best = 0,
    hit: (typeof topics)[number] | null = null;
  for (const t of topics) {
    let score = 0;
    for (const k of t.k) {
      if (k.includes(" ")) {
        if (text.includes(` ${k} `)) score += 2 + k.split(" ").length;
      } else if (words.some((w) => near(w, k))) score += k.length < 4 && k !== "3d" && k !== "ai" ? 1 : 2;
    }
    // A greeting in front of a real question does not win.
    if (score > best) {
      best = score;
      hit = t;
    }
  }
  return hit;
}

/** Words that say nothing about the subject. */
const small = new Set(
  "the and for you your his her him can could will would does did what when where which who how are was with from that this have has need want tell about please know use uses".split(
    " ",
  ),
);
const heavy = (t: string) =>
  plain(t)
    .split(" ")
    .filter((w) => w.length > 2 && !small.has(w));

/** A second look for questions that no topic covers: a tool by its name, or a question of the site that shares its words. */
export function search(question: string): { answer: Answer; sure: boolean } | null {
  const text = ` ${plain(question)} `,
    skill = skills.find((s) => text.includes(` ${plain(s.name)} `));
  if (skill && /\b(know|use|uses|work with|works with|good at|can he|aata|aati)\b/.test(text))
    return { answer: { text: skill.text, chips: ["Show me his projects", START] }, sure: true };
  const words = heavy(question);
  let best = 1.9,
    hit: Answer | null = null;
  for (const { q, a } of questions) {
    const inQ = heavy(q),
      inA = heavy(a),
      score = words.reduce(
        (n, w) => n + (inQ.some((x) => near(w, x)) ? 1.4 : inA.some((x) => near(w, x)) ? 0.6 : 0),
        0,
      );
    if (score > best) {
      best = score;
      hit = { text: a, chips: [START] };
    }
  }
  return hit && { answer: hit, sure: best > 2.7 };
}

/** The talk without a server: prepared answers, and a few questions that end in a ready message. */
export function makeLocal() {
  let step = -1,
    got: string[] = [];
  return (question: string): Answer => {
    const q = question.trim();
    if (step >= 0) {
      if (/^(stop|cancel|no|nahi|exit|back)\W*$/i.test(q)) {
        step = -1;
        return { text: "No problem. We stop here. Ask me anything else.", chips: opening.chips };
      }
      const other = q.endsWith("?") ? find(q) : null;
      if (other?.text)
        return {
          ...other,
          text: `${other.text} Now back to your message. ${brief[step].ask}`,
          chips: brief[step].chips,
        };
      got.push(q);
      if (++step < brief.length) return { text: brief[step].ask, chips: brief[step].chips };
      const [need, more, when, name] = got;
      step = -1;
      return {
        text: `Thank you, ${cut(name, 40)}. Your message is ready. Read it, then send it the way you like.`,
        acts: [
          {
            kind: "message",
            name: cut(name, 80),
            need: `What I need: ${need}\nWhat it should do: ${more}\nWhen: ${when}`,
          },
        ],
      };
    }
    const hit = find(q);
    if (hit && !hit.text) {
      step = 0;
      got = [];
      return { text: brief[0].ask, chips: brief[0].chips };
    }
    // A tool that was asked for by name, or a question of the site in nearly the same words, goes first.
    const more = search(q);
    if (more?.sure) return more.answer;
    if (hit) return hit;
    if (more) return more.answer;
    return {
      text: "I do not have an answer to that here, but Ahsan does. You can ask him directly, or I can write the message for you.",
      chips: [START, "What can he build?"],
      acts: [{ kind: "page", path: "/contact/" }],
    };
  };
}

const okAct = (a: unknown): a is Act => {
  const x = a as Record<string, unknown> | null;
  return (
    !!x &&
    ((x.kind === "project" && typeof x.slug === "string") ||
      (x.kind === "page" && typeof x.path === "string" && Object.hasOwn(pageNames, x.path)) ||
      (x.kind === "message" && typeof x.name === "string" && typeof x.need === "string") ||
      (x.kind === "call" && typeof x.about === "string") ||
      (x.kind === "game" && typeof x.game === "string" && Object.hasOwn(gameNames, x.game)) ||
      (x.kind === "move" && typeof x.move === "string" && Object.hasOwn(moveNames, x.move)))
  );
};
/** A talk that was kept in the browser. Another version of the site may have written it, so every part is checked. */
export function readLines(kept: string | null): Line[] {
  const all: unknown = JSON.parse(kept || "[]");
  if (!Array.isArray(all)) return [];
  return all.flatMap((l) =>
    typeof l?.text === "string" && (l.who === "me" || l.who === "you")
      ? [
          {
            who: l.who,
            text: l.text,
            chips: Array.isArray(l.chips) ? l.chips.filter((c: unknown) => typeof c === "string") : undefined,
            acts: Array.isArray(l.acts) ? l.acts.filter(okAct) : undefined,
          },
        ]
      : [],
  );
}
/** Asks the back end. Throws when it does not answer, and the caller goes on with the prepared answers. */
export async function askServer(lines: Line[]): Promise<Answer> {
  // The talk must begin with the visitor and take turns, so the opening line stays out.
  const talk = lines.slice(lines.findIndex((l) => l.who === "you")).slice(-19);
  if (talk[0].who === "me") talk.shift();
  const res = await fetch(`${CHAT}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(45_000),
    body: JSON.stringify({
      messages: talk.map((l) => ({
        role: l.who === "you" ? "user" : "assistant",
        text: cut(l.text, l.who === "you" ? 800 : 3000),
      })),
    }),
  });
  if (!res.ok) throw new Error(String(res.status));
  const data = await res.json();
  if (typeof data?.reply !== "string" || !data.reply) throw new Error("reply");
  return { text: data.reply, acts: Array.isArray(data.acts) ? data.acts.filter(okAct).slice(0, 3) : [] };
}

/** Sends the contact form, or a card of the talk, to the back end. False means that it was not sent, and the caller offers the mail app. */
export async function sendMail(letter: {
  name: string;
  email?: string;
  /** An email or a phone number, from a card. */
  contact?: string;
  kind: string;
  need: string;
  site: string;
  /** Only for a call: the moment, and the time zone of the visitor. */
  at?: string;
  zone?: string;
}) {
  if (!MAIL) return false;
  try {
    const res = await fetch(`${MAIL}/mail`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify(letter),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Any part of the page can hand a question to the agent. */
export const ask = (question = "") =>
  window.dispatchEvent(new CustomEvent("ask-agent", { detail: question }));
