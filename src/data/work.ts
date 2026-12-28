type Project = {
  slug: string;
  name: string;
  kind: string;
  line: string;
  state: string;
  need: string;
  built: string[];
  proof: string;
  tools: string[];
  live?: string;
};
/** A project, its pictures (each one has two or more), the light it throws on the room, and the tiles of the tools it used. */
export type Piece = Project & {
  shots: string[];
  phone?: string;
  tiles: string[];
  also?: string[];
  light: string;
};

/**
 * The projects on this site, in the order of the wall.
 * Only work that may be shown stands here. A client who has not agreed yet stays out of this folder.
 */
export const work: Piece[] = [
  {
    slug: "lynorm",
    name: "LYNORM",
    kind: "My own studio",
    line: "The studio I co-founded, with 3D on the first screen and an AI assistant you can watch at work.",
    state: "Live",
    live: "https://lynorm.vercel.app/",
    need: "Our studio needed a site that proves what we sell. If the site is ordinary, the pitch is too.",
    built: [
      "One 3D scene of blocks that starts out of line and sets into place",
      "Norm, a helper with prepared answers to common questions",
      "A contact form with checks, limits and safe storage on the server",
    ],
    proof: "It has a second version for computers without a graphics card, drawn from the same scene.",
    tools: ["Next.js", "Three.js", "GSAP", "Tailwind CSS", "Zod"],
    light: "#7a1730",
    shots: ["lynorm-1", "lynorm-2"],
    tiles: ["next", "three", "gsap", "tailwind"],
    also: ["react"],
  },
  {
    slug: "school-software",
    name: "Al-Asr School System",
    kind: "School management software",
    line: "Attendance, fees and messages to parents, without the paper.",
    state: "Built, in testing",
    need: "Al-Asr School System runs Islah Campus, and a school runs on registers, fee slips and phone calls. The director needed one screen that says who is absent, who has paid and what is left.",
    built: [
      "Attendance on a teacher's phone, where only the absent children are tapped",
      "Fees, family payments, printed vouchers and receipts",
      "WhatsApp messages to parents, sent from the school's own number",
    ],
    proof:
      "English and Urdu, light and dark, with more than 300 automated tests behind it. The numbers in these pictures are invented.",
    tools: ["React", "TypeScript", "Supabase", "PostgreSQL", "Vitest"],
    light: "#1f3f9a",
    shots: ["school-1", "school-2"],
    tiles: ["react", "typescript", "supabase", "postgres"],
    also: ["whatsapp"],
  },
  {
    slug: "lead-engine",
    name: "Lead Engine",
    kind: "Automation in Python",
    line: "It finds businesses, studies their websites and drafts the email. A person sends it.",
    state: "In trial",
    need: "Finding the right businesses by hand takes whole days. Sending them careless email costs more than that.",
    built: [
      "Daily jobs that search one niche and check every website they find",
      "Drafts that a person reads and approves before they exist in the mailbox",
      "Reports that say what was skipped, and why",
    ],
    proof: "There is no send function in the code, and a test fails if anyone adds one.",
    tools: ["Python", "PostgreSQL", "GitHub Actions", "Google APIs"],
    light: "#8f3a12",
    shots: ["lead-1", "lead-2"],
    tiles: ["python", "postgres", "actions"],
  },
  {
    slug: "university-of-sahiwal",
    name: "University of Sahiwal",
    kind: "Concept website redesign",
    state: "Concept, made as an assignment",
    line: "A student's redesign of a busy university website.",
    need: "A university site has to serve new applicants, students and staff at the same time. The brief was to redesign it so each of them finds the right page quickly.",
    built: [
      "One clear menu for admissions, departments, events and scholarships",
      "Department cards that list the programs of each faculty",
      "Events and news that stay easy to scan",
    ],
    proof: "Written in plain HTML, Tailwind CSS and JavaScript, so it opens without a framework.",
    tools: ["HTML", "Tailwind CSS", "JavaScript"],
    live: "https://uniofsahiwal.netlify.app/",
    light: "#7d5c0c",
    shots: ["uni-1", "uni-2"],
    tiles: ["html", "css", "tailwind", "javascript"],
  },
  {
    slug: "food-point",
    name: "Food Point",
    kind: "Website for a fast food shop in Okara",
    state: "Live preview",
    line: "A fast food menu you can order from in a few taps.",
    need: "A local fast food shop needed its menu, deals and address in one place, on the phones its customers already use.",
    built: [
      "A menu with prices and a cart",
      "Deals with their own section",
      "An admin panel for the shop, and orders over WhatsApp",
    ],
    proof: "Built mobile first in plain HTML, Tailwind CSS and JavaScript.",
    tools: ["HTML", "Tailwind CSS", "JavaScript"],
    live: "https://aufp.vercel.app/",
    light: "#7c3608",
    shots: ["food-1", "food-2"],
    tiles: ["html", "tailwind", "javascript"],
    also: ["css", "whatsapp"],
  },
];
export const shotSrc = (name: string) => `/work/${name}.webp`;
export const usedIn = (tile: string) => work.filter((p) => p.tiles.includes(tile) || p.also?.includes(tile));
