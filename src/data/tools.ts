/** What each tool is, and why he uses it, in words that everybody understands. */
export const tools: Record<string, { what: string; why: string }> = {
  react: {
    what: "It builds the screens of a website from small pieces.",
    why: "When you want a change, I change one piece and the rest stays safe.",
  },
  next: {
    what: "It runs a complete website, from the pages to the server.",
    why: "Pages open fast, and Google can read them.",
  },
  typescript: {
    what: "It is JavaScript that checks itself while I write.",
    why: "It finds my mistakes before you see them.",
  },
  javascript: {
    what: "It is the language that makes websites work.",
    why: "Every phone and computer understands it.",
  },
  three: {
    what: "It shows real 3D inside the browser.",
    why: "This keyboard and these icons are made with it.",
  },
  gsap: { what: "It moves things on the page.", why: "I can decide exactly when and how each thing moves." },
  tailwind: {
    what: "It gives a website its colours, sizes and spaces.",
    why: "The design stays the same on every page and every screen.",
  },
  html: {
    what: "It is the skeleton of every web page.",
    why: "Clean HTML helps Google, and people who use a screen reader.",
  },
  css: { what: "It decides how a page looks.", why: "One page can fit a small phone and a big screen." },
  node: {
    what: "It runs JavaScript on the server.",
    why: "It handles forms, orders and messages between tools.",
  },
  python: {
    what: "It is a language for automation and AI.",
    why: "My daily jobs run on it, like finding and checking businesses.",
  },
  postgres: {
    what: "It is a database. It keeps your records.",
    why: "Fees, orders and names stay correct, even with many users.",
  },
  supabase: {
    what: "It gives an app its login, database and file storage.",
    why: "Each person sees only what they are allowed to see.",
  },
  shopify: {
    what: "It connects an online shop to other tools.",
    why: "Orders and stock can move without copying by hand.",
  },
  n8n: {
    what: "It joins apps together into one workflow.",
    why: "You can see every step of the automation and change it.",
  },
  whatsapp: {
    what: "It sends messages from a business number.",
    why: "Parents, customers and staff already read WhatsApp.",
  },
  actions: {
    what: "It runs jobs by itself, at a set time.",
    why: "It tests my code and starts the daily work.",
  },
  github: {
    what: "It keeps every version of the code.",
    why: "If something breaks, I can go back to the version that worked.",
  },
  vercel: { what: "It puts a website online.", why: "You get a private link to look at while I work." },
  figma: {
    what: "It is where I draw the screens of a website or an app.",
    why: "You can see the design and ask for changes before I write any code.",
  },
  canva: {
    what: "It makes posts, covers and other pictures.",
    why: "You can open the file later and change the words yourself.",
  },
  premiere: {
    what: "It is a full video editor for the computer.",
    why: "I use it when a video needs clean cuts, good sound and the right colours.",
  },
  capcut: {
    what: "It edits short videos for phones.",
    why: "Captions and quick cuts for Reels, Shorts and TikTok are fast to make.",
  },
  filmora: {
    what: "It is a simple video editor with ready titles and effects.",
    why: "It is quick for small jobs, so you do not wait long.",
  },
  googleads: {
    what: "It shows your ad to people who search on Google.",
    why: "They are already looking for what you sell.",
  },
  metaads: {
    what: "It shows your ad on Facebook and Instagram.",
    why: "I can choose the city, the age and the interests of the people who see it.",
  },
  tiktokads: {
    what: "It shows your video between the videos on TikTok.",
    why: "A short, honest video can reach people who do not know you yet.",
  },
};

/** The colour of the whole room while a tool is shown. Dark enough for cream words, and no two neighbours alike. */
export const rooms: Record<string, string> = {
  react: "#006c88",
  next: "#a11d3a",
  typescript: "#1c55b8",
  javascript: "#805c00",
  three: "#b83a0c",
  gsap: "#0a7532",
  tailwind: "#00706a",
  html: "#b03018",
  css: "#3049b8",
  node: "#3a721e",
  python: "#14598a",
  postgres: "#4a4a94",
  supabase: "#04744f",
  shopify: "#566b00",
  n8n: "#ab244b",
  whatsapp: "#08733a",
  actions: "#9b4600",
  github: "#5a3a2c",
  vercel: "#30343f",
  figma: "#8c2f12",
  canva: "#00697a",
  premiere: "#3b3596",
  capcut: "#4a3f35",
  filmora: "#0a6a5e",
  googleads: "#7a5600",
  metaads: "#0b55c4",
  tiktokads: "#a81440",
};
