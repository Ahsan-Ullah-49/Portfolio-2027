import { site } from "@/data/site";
import { faq } from "./faq";
import { offers } from "./offers";
import { services } from "./services";
import { steps } from "./steps";
import tiles from "./tiles.json";
import { tools } from "./tools";
import { work } from "./work";

/** Things the agent can put on the screen beside its words. The back end in `agent/` returns the same ones. */
export type Act =
  | { kind: "project"; slug: string }
  | { kind: "page"; path: string }
  | { kind: "message"; name: string; need: string }
  | { kind: "call"; about: string }
  | { kind: "game"; game: GameName }
  | { kind: "move"; move: MoveName };
export type GameName = keyof typeof gameNames;
export type MoveName = keyof typeof moveNames;
export type Answer = { text: string; chips?: string[]; acts?: Act[] };

export const gameNames = {
  chess: "Chess",
  race: "Car race",
  hands: "Rock paper scissors",
  bugs: "Bug hunt",
  three: "Three in a row",
} as const;
/** Every one of them is an act in `three/robot/acts.ts`. */
export const moveNames = {
  dance: "Dance",
  five: "High five",
  flip: "Flip",
  walk: "Moonwalk",
  skate: "Skate",
  umbrella: "Fly",
  snow: "Snowball",
  juggle: "Juggle",
  drink: "Drink tea",
  music: "Music",
  love: "Hug",
  hop: "Jump",
  spin: "Spin",
  bow: "Bow",
  wave: "Wave",
} as const;
export const pageNames: Record<string, string> = {
  "/contact/": "Open the contact page",
  "/web-development/": "See web development",
  "/ai-automation/": "See AI automation",
  "/ui-ux-design/": "See UI/UX design",
  "/video-editing/": "See video editing",
  "/digital-marketing/": "See digital marketing",
};
export const START = "Start a project";
export const opening: Answer = {
  text: "Hi, I am Enter. What do you want to know about Ahsan?",
  chips: [START, "What can he build?", "Show me his projects", "How much does a website cost?"],
};

/** Some texts of the site are written as Ahsan. The robot must not say "I" for him. */
const says = (text: string) => (/\b(I|my|me)\b/.test(text) ? `Ahsan says: ${text}` : text);
const a = (start: string) => faq.find((f) => f.q.startsWith(start))!.a;
const o = (slug: string, start: string) =>
  says(offers.find((x) => x.slug === slug)!.faq.find((f) => f.q.startsWith(start))!.a);
const s = (word: string) => says(services.find((x) => x.word === word)?.d ?? "");
const project = (slug: string): Act => ({ kind: "project", slug });
const page = (path: string): Act => ({ kind: "page", path });

/** The words that lead to an answer. A phrase counts more than a word. Some are Roman Urdu, because many visitors write that way. */
type Topic = Answer & { k: string[] };
export const topics: Topic[] = [
  {
    k: ["hello", "hi", "hey", "salam", "assalam", "aoa", "good morning", "good evening"],
    text: "Hello. What would you like to know?",
    chips: ["What can he build?", "Show me his projects", START],
  },
  {
    k: ["thanks", "thank you", "shukria", "great", "nice", "perfect"],
    text: "You are welcome. If you are ready, I can write your message to Ahsan.",
    chips: [START],
  },
  {
    k: [
      "book a call",
      "call me",
      "phone call",
      "video call",
      "meeting",
      "talk to ahsan",
      "speak to ahsan",
      "zoom",
    ],
    text: "Pick a day and a time here. Ahsan confirms it himself.",
    acts: [{ kind: "call", about: "" }],
  },
  {
    k: ["bye", "goodbye", "khuda hafiz", "allah hafiz"],
    text: "Goodbye. I am here if you think of something else.",
  },
  {
    k: [
      "who is",
      "who is ahsan",
      "about him",
      "about ahsan",
      "tell me about ahsan",
      "introduce",
      "experience",
      "how many years",
      "kaun",
    ],
    text: a("Who is"),
    chips: ["Show me his projects", "Where did he learn?"],
  },
  {
    k: [
      "where did he learn",
      "learn",
      "study",
      "education",
      "degree",
      "certificate",
      "course",
      "bano qabil",
      "qualification",
    ],
    text: "He learned web development and AI automation at Bano Qabil. After that he learned by building real projects.",
    chips: ["Show me his projects"],
  },
  {
    k: [
      "what can he build",
      "what can he do",
      "what does he do",
      "services",
      "service",
      "offer",
      "help me with",
      "kya karta",
      "kya banata",
    ],
    text: a("What can he build"),
    chips: ["3D websites", "AI automation", "Web software", "Video editing", "Digital marketing"],
  },
  {
    k: [
      "business website",
      "business websites",
      "company website",
      "restaurant",
      "small business",
      "landing page",
      "need a website",
      "website chahiye",
      "website banwani",
    ],
    text: s("Business websites"),
    acts: [project("cheezious-3d")],
    chips: [START, "How much does a website cost?"],
  },
  {
    k: ["3d", "3d website", "3d websites", "three.js", "threejs", "webgl", "motion", "animation"],
    text: "Yes, this is what he likes most. This whole site is one example. Cheezious 3D, Bus Karo and Chaap Shoes are three more, and you can play with all of them. Slow computers get a simple version, so nobody sees an empty page.",
    acts: [project("cheezious-3d"), project("bus-karo-3d"), project("chaap-shoes-3d")],
    chips: [START],
  },
  {
    k: [
      "web software",
      "software",
      "system",
      "dashboard",
      "school",
      "management",
      "app",
      "portal",
      "attendance",
      "fees",
    ],
    text: "He builds systems that run in the browser: records, fees, orders and reports. The school system is a good example.",
    acts: [project("school-software")],
    chips: [START],
  },
  {
    k: [
      "ai",
      "ai automation",
      "automation",
      "automate",
      "what is ai automation",
      "repeated work",
      "n8n",
      "bot",
    ],
    text: a("What is AI automation"),
    acts: [project("lead-engine")],
    chips: ["Can he build an agent like you?", START],
  },
  {
    k: [
      "agent like you",
      "build an agent",
      "customer support",
      "support agent",
      "chatbot",
      "chat bot",
      "like you",
      "ai agent",
    ],
    text: "Yes. He can build an agent for your business that answers your customers, shows them the right thing and hands the hard questions to a person.",
    chips: [START],
  },
  {
    k: ["design", "ui", "ux", "ui/ux", "logo", "figma", "canva", "designer"],
    text: s("UI/UX design"),
    acts: [page("/ui-ux-design/")],
    chips: [START, "Show me his projects"],
  },
  {
    k: [
      "video",
      "videos",
      "video editing",
      "edit",
      "editor",
      "reels",
      "shorts",
      "youtube",
      "premiere",
      "capcut",
      "filmora",
      "ai video",
      "ai videos",
    ],
    text: a("Does he edit videos"),
    acts: [page("/video-editing/")],
    chips: [START],
  },
  {
    k: [
      "marketing",
      "digital marketing",
      "ads",
      "ad",
      "google ads",
      "meta ads",
      "facebook",
      "instagram",
      "tiktok",
      "tiktok ads",
      "facebook ads",
      "advertise",
      "promote",
      "more customers",
    ],
    text: a("Can he run ads"),
    acts: [page("/digital-marketing/")],
    chips: [START],
  },
  {
    k: [
      "cost",
      "price",
      "how much",
      "budget",
      "rate",
      "charge",
      "charges",
      "expensive",
      "cheap",
      "paise",
      "kitne",
      "kitna",
      "qeemat",
      "discount",
    ],
    text: a("How much"),
    chips: [START, "How do payments work?"],
  },
  {
    k: ["payment", "payments", "pay", "advance", "invoice", "how do payments work"],
    text: "You agree on the price and on how you pay in writing before any work starts. Ahsan tells you the details for your project.",
    chips: [START],
  },
  {
    k: ["refund", "money back", "cancel"],
    text: "Ask Ahsan about this before the work starts, and agree on it in writing. I can write the question to him for you.",
    chips: [START],
    acts: [page("/contact/")],
  },
  {
    k: ["how long", "how much time", "deadline", "when ready", "days", "weeks", "fast", "kitne din", "time"],
    text: "It depends on the size of the work. Tell Ahsan what you need, and you agree on the date in writing before he starts.",
    chips: [START],
  },
  {
    k: [
      "outside pakistan",
      "abroad",
      "country",
      "remote",
      "international",
      "usa",
      "uk",
      "dubai",
      "time zone",
      "clients outside",
    ],
    text: a("Does he work with clients outside"),
  },
  {
    k: ["where", "location", "city", "lives", "based", "okara", "pakistan", "address"],
    text: `He works from ${site.city}, ${site.country}, with people in any time zone.`,
  },
  {
    k: ["who owns", "own the website", "ownership", "source code", "code mine", "domain"],
    text: a("Who owns"),
  },
  {
    k: ["hire", "job", "team", "full time", "freelance", "employee", "position", "available", "vacancy"],
    text: "Yes, you can hire him for one project or for your team.",
    chips: [START, "Can I see his CV?"],
  },
  {
    k: ["cv", "resume", "can i see his cv", "github", "linkedin"],
    text: "His CV and his GitHub are linked at the bottom of every page.",
    acts: [page("/contact/")],
  },
  {
    k: [
      "contact",
      "whatsapp",
      "phone number",
      "number",
      "email",
      "call",
      "talk to him",
      "message him",
      "rabta",
      "raabta",
    ],
    text: `WhatsApp ${site.whatsapp.label}, or email ${site.email}. I can also write the message for you.`,
    chips: [START],
    acts: [page("/contact/")],
  },
  {
    k: [
      "projects",
      "project",
      "portfolio",
      "his work",
      "examples",
      "show me his projects",
      "past work",
      "kaam dikhao",
    ],
    text: `He shows ${work.length} projects here. These three are a good start.`,
    acts: work.slice(0, 3).map((p) => project(p.slug)),
    chips: work.slice(3).map((p) => p.name),
  },
  ...work.map((p) => ({
    k: [p.name.toLowerCase(), p.slug.replaceAll("-", " ")],
    text: `${p.name}: ${p.line}`,
    acts: [project(p.slug)],
  })),
  {
    k: [
      "tools",
      "technology",
      "tech stack",
      "stack",
      "languages",
      "react",
      "next.js",
      "nextjs",
      "python",
      "node",
      "typescript",
      "supabase",
    ],
    text: "On these projects he worked with Next.js, React, TypeScript and Three.js for what you see, and Node.js, Python, PostgreSQL and Supabase for what runs it. He designs in Figma and Canva, and edits videos in Premiere Pro, CapCut and Filmora.",
    chips: ["Show me his projects"],
  },
  {
    k: ["how does it work", "how do you work", "process", "steps", "how does he work", "kaise kaam"],
    text: `It goes in ${steps.length} steps: ${steps.map((x) => x.t.toLowerCase()).join(", ")}. You see the work on a private link the whole time, and you tell him what to change.`,
    chips: [START, "How much does a website cost?"],
  },
  {
    k: ["review", "reviews", "testimonial", "testimonials", "feedback", "rating"],
    text: "There are no reviews on this site yet. Look at the projects instead: some of them are online, so you can try them yourself.",
    acts: [project("lynorm")],
    chips: ["Show me his projects"],
  },
  {
    k: ["english", "urdu", "speak", "language", "which language"],
    text: "This site is in English. You can also write to him in Urdu.",
    chips: [START],
  },
  {
    k: ["what can you do", "tricks", "trick", "bored", "fun", "joke", "sing"],
    text: "I dance, juggle, flip, and play rock, paper, scissors. You can also pick me up with the pointer and throw me. I always walk home.",
    chips: ["Dance", "High five", "Play a game"],
  },
  {
    k: ["phones", "mobile", "responsive", "work on phones"],
    text: o("web-development", "Will the site work on phones"),
  },
  {
    k: ["improve", "redesign", "old site", "already have", "existing", "repair", "fix my site"],
    text: o("web-development", "Can you improve"),
    chips: [START],
  },
  {
    k: ["google", "seo", "rank", "search", "find it on google"],
    text: o("web-development", "Will people find it"),
  },
  {
    k: ["need from me", "what do you need", "prepare", "photos", "to start"],
    text: o("web-development", "What do you need from me"),
  },
  {
    k: ["privacy", "data", "store", "cookies", "save my"],
    text: "This site sets no cookies. A message goes to Ahsan only when you send it yourself. When the live AI is on, an AI service reads what you type here, so please do not write passwords or secrets.",
  },
  {
    k: ["who are you", "are you real", "are you human", "robot", "your name", "enter", "are you ai"],
    text: "I am Enter, the agent Ahsan built for this site. Without a connection to the AI I answer from texts he prepared, so I only know his work and how to reach him.",
    chips: ["Can he build an agent like you?"],
  },
  {
    k: [
      "how do i start",
      "start",
      "begin",
      "start a project",
      "order",
      "need help",
      "interested",
      "quote",
      "work with him",
    ],
    text: "",
  },
];

/** Every tool by its name, for questions such as "does he know Figma?". */
export const skills = tiles.flatMap((t) => {
  const about = tools[t.id];
  return about ? [{ name: t.name, text: `Yes, he works with ${t.name}. ${says(about.what)}` }] : [];
});

/** All questions with answers on the site. The agent looks here when no prepared topic fits. */
export const questions = [...faq, ...offers.flatMap((x) => x.faq)].map(({ q, a }) => ({ q, a: says(a) }));

/** The questions the agent asks before it writes the message. */
export const brief = [
  {
    ask: "Good. What do you need?",
    chips: ["A 3D website", "A business website", "Web software", "AI automation", "A video", "Ads"],
  },
  { ask: "Tell me a little more. What should it do for you?" },
  { ask: "When do you need it?", chips: ["As soon as possible", "In the next month", "There is no hurry"] },
  { ask: "And what is your name?" },
];
