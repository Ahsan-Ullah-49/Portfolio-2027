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
/** One thing the work does, and the picture that shows it: a screen, or one or two phones. */
export type Scene = { t: string; d: string; pic?: string; phones?: string[] };
/** A project, its pictures (each one has two or more), the light it throws on the room, and the tiles of the tools it used. */
export type Piece = Project & {
  shots: string[];
  /** The long picture that scrolls in the window on top of its page, with its height at a width of 1440. */ tall?: [
    name: string,
    height: number,
  ];
  /** Stands beside the window on top of its page. */ phone?: string;
  scenes: Scene[];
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
    slug: "cheezious-3d",
    name: "Cheezious 3D",
    kind: "A 3D menu you can play with",
    state: "Unofficial concept, live",
    line: "A burger that builds itself, a pizza you can cut, and a cart that packs its own bag.",
    need: "Most food websites are a list with prices. I wanted to show how a menu feels when you can touch the food. I took a brand that everyone here knows and made my own version for fun.",
    built: [
      "Eight rooms of 3D and motion, from the burger to the bag",
      "A full menu with sizes, deals and a cart that adds everything up",
      "A phone version, and a simple version for computers without 3D",
    ],
    proof:
      "This is my own hobby project. Cheezious did not order it and has no part in it. The name, the logo and the food photos belong to them, and no real order is sent.",
    tools: ["Three.js", "TypeScript", "GSAP", "Lenis", "Vite"],
    live: "https://cheezious-3d-concept.vercel.app/",
    light: "#8f1d10",
    shots: ["cheezious-1", "cheezious-2"],
    phone: "cheezious-phone-1",
    scenes: [
      {
        t: "The burger builds itself",
        d: "Scroll, and the bun, the chicken, the lettuce and the mayo land one by one. Then grab it and pull it apart.",
        pic: "cheezious-1",
      },
      {
        t: "Cut a slice of pizza",
        d: "The wheel cuts, the slice comes out and the cheese pulls. A ruler on the side counts how long it gets.",
        pic: "cheezious-2",
      },
      {
        t: "A menu book with real pages",
        d: "The pages turn as you scroll. Tap a dish, and it goes into your cart.",
        pic: "cheezious-3",
      },
      {
        t: "A scale for your hunger",
        d: "Drop food on the pan. The needle goes from snack to party, and the price adds up next to it.",
        pic: "cheezious-4",
      },
      {
        t: "Good with one thumb",
        d: "On a phone every scene is drawn again for the small screen. The buttons stay close to your thumb.",
        phones: ["cheezious-phone-1", "cheezious-phone-2"],
      },
    ],
    tiles: ["three", "typescript", "gsap", "css"],
    also: ["html", "javascript", "vercel"],
  },
  {
    slug: "bus-karo-3d",
    name: "Bus Karo",
    kind: "A 3D seat picker for Lahore",
    state: "Concept, live",
    line: "Step inside Lahore's buses, choose a window seat and hold it with a cloth.",
    need: "Buying a ticket online is usually a form and a grid of small squares. I wanted people to see the bus, walk inside and sit down before they pay.",
    built: [
      "Five rides in 3D: Green Bus, Metro Bus, Speedo, Orange Line and Tram",
      "A map of Lahore that finds the way between two stops, with the fare",
      "A pretend counter that prints your ticket",
    ],
    proof:
      "Every bus and every street is built by code, without a single 3D model file. It is a concept, so no real ticket is sold.",
    tools: ["Three.js", "TypeScript", "GSAP", "Vite"],
    live: "https://bus-karo-3d.vercel.app/",
    light: "#0b6a34",
    shots: ["bus-1", "bus-2"],
    phone: "bus-phone-1",
    scenes: [
      {
        t: "Choose your ride",
        d: "Five rides wait at the stop. You can blow the horn, open the doors and make it rain.",
        pic: "bus-1",
      },
      {
        t: "Walk inside",
        d: "You stand in the bus and look around. The free seats are easy to see, and one tap lets you sit.",
        pic: "bus-2",
      },
      {
        t: "Hold it with a cloth",
        d: "In Lahore, a cloth on a seat means it is taken. Here it falls on your seat and stays there.",
        pic: "bus-3",
      },
      {
        t: "Find the way",
        d: "Say where you are and where you want to go. The map shows the ride, the change and the price.",
        pic: "bus-4",
      },
      {
        t: "The whole bus on a phone",
        d: "The same bus, with a seat plan under it. You can choose with one hand.",
        phones: ["bus-phone-1", "bus-phone-2"],
      },
    ],
    tiles: ["three", "typescript", "gsap", "css"],
    also: ["html", "javascript", "vercel"],
  },
  {
    slug: "chaap-shoes-3d",
    name: "Chaap Shoes",
    kind: "A 3D shoe store",
    state: "Concept, live",
    line: "Four pairs of shoes walk over sand, clay, snow and wet cement, and leave their print.",
    need: "In a normal shoe store online, every pair is a photo on a white page. I wanted the shoes to walk, so you see what each sole is made for.",
    built: [
      "One long walk over four grounds, moved by your scroll",
      "Footprints that press into the ground, made from the real soles",
      "Colours to choose, and a box that closes over your pair",
    ],
    proof:
      "The shoes are 3D scans, made small enough for a phone. It is a concept store, so nothing you type is sent.",
    tools: ["Three.js", "TypeScript", "GSAP", "Lenis", "Vite"],
    live: "https://chaap-shoes-3d.vercel.app/",
    light: "#80501c",
    shots: ["chaap-1", "chaap-2"],
    phone: "chaap-phone-1",
    scenes: [
      {
        t: "Shoes that walk by themselves",
        d: "Scroll, and the boots walk through the name in the sand. Every step leaves a real print.",
        pic: "chaap-2",
      },
      {
        t: "See what each part does",
        d: "Small labels point at the collar and the sole while the shoe turns in front of you.",
        pic: "chaap-3",
      },
      {
        t: "Turn it over",
        d: "The sole is the part you never see in a store. Here you turn the boot with your finger and look.",
        pic: "chaap-4",
      },
      {
        t: "Four grounds, four pairs",
        d: "Choose the ground you walk on, and you have found your pair.",
        pic: "chaap-1",
      },
      {
        t: "The same walk on a phone",
        d: "The camera looks from above, so the shoes and the prints fit on a small screen.",
        phones: ["chaap-phone-1", "chaap-phone-2"],
      },
    ],
    tiles: ["three", "typescript", "gsap", "css"],
    also: ["html", "javascript", "vercel"],
  },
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
    phone: "lynorm-phone-1",
    scenes: [
      {
        t: "The assistant at work",
        d: "A guest writes at two in the night. You can watch the AI assistant read the message, check the calendar and answer.",
        pic: "lynorm-1",
      },
      {
        t: "Every service has its own 3D scene",
        d: "The page for websites has a site that comes apart into its pieces. The page for AI has a round ball made of small blocks.",
        pic: "lynorm-4",
      },
      {
        t: "Your words, built from blocks",
        d: "Type what you need, and small blocks build your words on the wall. That makes writing to us fun.",
        pic: "lynorm-5",
      },
      {
        t: "The same on a phone",
        d: "Nothing is missing on a small screen. The 3D is lighter there, so it stays smooth.",
        phones: ["lynorm-phone-1", "lynorm-phone-2"],
      },
    ],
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
    phone: "school-phone-1",
    scenes: [
      {
        t: "The whole school on one screen",
        d: "The director opens it and sees the fees, the salaries, the bills and what is left at the end of the month.",
        pic: "school-1",
      },
      {
        t: "Attendance on the teacher's phone",
        d: "The teacher taps only the children who are absent, and saves. It works in English and in Urdu.",
        phones: ["school-phone-1", "school-phone-2"],
      },
      {
        t: "Who has not paid yet",
        d: "Pick a child, type the amount, and print the receipt. The old balance is added by itself.",
        pic: "school-4",
      },
      {
        t: "Vouchers for every family",
        d: "One click makes them all: one copy for the parents and one for the school.",
        pic: "school-3",
      },
      {
        t: "One button for Urdu",
        d: "The whole software changes its language and its direction. There is a dark version too.",
        pic: "school-2",
      },
    ],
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
    scenes: [
      {
        t: "It finds the businesses",
        d: "Every day it looks for one kind of business in one place. Each one gets a line in a list.",
        pic: "lead-3",
      },
      {
        t: "It checks their website",
        d: "It opens the website like a customer and writes down what is slow, missing or hard to use.",
        pic: "lead-4",
      },
      {
        t: "It writes the first email",
        d: "The email talks about that one website. It says what was found there, in simple words.",
        pic: "lead-5",
      },
      {
        t: "You always decide",
        d: "It cannot send anything. A person reads every email and presses the button.",
        pic: "lead-2",
      },
    ],
    tiles: ["python", "postgres", "actions"],
  },
];
export const shotSrc = (name: string) => `/work/${name}.webp`;
export const usedIn = (tile: string) => work.filter((p) => p.tiles.includes(tile) || p.also?.includes(tile));
