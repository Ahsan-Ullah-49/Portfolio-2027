// The library of the agent: every fact of the site, cut into small passages, and a search over them.
const small = new Set(
  "the a an and or of to in on for with is are was be it he she his her him you your i me my we our they this that what which who how when where why can could will would does do did has have had about from by at as if not no there please tell know want need get ahsan ullah afzal kya hai ka ki ke ko mein main se aur ho hain".split(
    " ",
  ),
);
/** Words that mean the same here. The left one is what the library writes. */
const same = {
  price: "cost rate rates charge charges fee budget paisa paise qeemat kitna kitne expensive cheap",
  website: "site web webpage page pages sites websites",
  video: "videos reel reels short shorts film youtube edit editing editor",
  marketing: "ads ad advert advertise promote facebook instagram tiktok google",
  automation: "automate automatic bot bots workflow n8n",
  agent: "chatbot chat assistant rag support",
  contact: "email mail whatsapp phone number call reach message rabta raabta",
  project: "projects work portfolio example examples kaam",
  experience: "years year old background career",
  study: "learn learned education degree course certificate qualification school parha",
  start: "begin process steps step shuru",
  time: "long days weeks deadline duration din",
  design: "ui ux figma logo canva designer",
  software: "system app dashboard portal management records",
};
const means = new Map(Object.entries(same).flatMap(([k, list]) => list.split(" ").map((w) => [w, k])));

const words = (text) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/https?:\/\/\S+/g, " ")
    .match(/[\p{L}\p{N}]+/gu)
    ?.filter((w) => w.length > 1 && !small.has(w))
    .flatMap((w) => {
      const root = w.length > 4 ? w.replace(/(ies|es|s|ing|ed)$/, "") : w,
        also = means.get(w);
      return also ? [root, also] : [root];
    }) ?? [];

/** Cuts the text at its headings. A long part is cut again at its lines, and every piece keeps the name of its part. */
export function cut(facts, most = 700) {
  const parts = [];
  let title = "",
    under = "",
    lines = [];
  const close = () => {
    const name = [title, under].filter(Boolean).join(": ");
    let piece = "";
    const add = () => piece.trim() && parts.push({ name, text: piece.trim() });
    for (const line of lines) {
      if (piece && piece.length + line.length > most) {
        add();
        piece = "";
      }
      piece += `${line}\n`;
    }
    add();
    lines = [];
  };
  for (const line of facts.split("\n")) {
    const head = /^(#{1,3})\s+(.*)$/.exec(line);
    if (!head) {
      if (line.trim()) lines.push(line.trim());
      continue;
    }
    close();
    if (head[1].length < 3) {
      title = head[2];
      under = "";
    } else under = head[2];
  }
  close();
  return parts;
}

/** Ranks the passages by how rare the shared words are (BM25). The name of a passage counts double. */
export function makeLibrary(facts) {
  const parts = cut(facts).map((p) => {
      const list = [...words(p.name), ...words(p.name), ...words(p.text)],
        count = new Map();
      for (const w of list) count.set(w, (count.get(w) ?? 0) + 1);
      return { ...p, count, size: list.length };
    }),
    mean = parts.reduce((n, p) => n + p.size, 0) / (parts.length || 1),
    seen = new Map();
  for (const p of parts) for (const w of p.count.keys()) seen.set(w, (seen.get(w) ?? 0) + 1);
  return {
    parts,
    names: [...new Set(parts.map((p) => p.name.split(":")[0]).filter(Boolean))],
    find(question, most = 6) {
      const asked = [...new Set(words(question))];
      return parts
        .map((p) => {
          let score = 0;
          for (const w of asked) {
            const n = p.count.get(w);
            if (!n) continue;
            const rare = Math.log(1 + (parts.length - seen.get(w) + 0.5) / (seen.get(w) + 0.5));
            score += (rare * n * 2.4) / (n + 1.4 * (0.3 + (0.7 * p.size) / mean));
          }
          return { p, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, most)
        .map(({ p }) => `[${p.name}]\n${p.text}`);
    },
  };
}
