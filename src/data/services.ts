type Service = {
  word: string;
  t: string;
  mark: string;
  d: string;
  get: string[];
  see: [label: string, href: string];
  ground: string;
  text: string;
  /** The colour of the large word. It is cream when nothing is set. */
  ink?: string;
  flat: string;
};
/** What he can be hired for, in the order of the page. `word` runs behind the laptop, `mark` is the part of the heading that gets a strip of colour, `ground` is the colour of the room, `text` is the colour of the words on it, `flat` is the picture without 3D. */
export const services: Service[] = [
  {
    word: "3D websites",
    t: "A website people remember",
    mark: "remember",
    d: "Things move, turn and react when people scroll. It feels alive, so people remember your name.",
    get: ["Made only for your brand", "Works on phones and on slow computers", "Opens fast"],
    see: ["See LYNORM", "/work/lynorm/"],
    ground: "#ff6b2c",
    text: "#0d1019",
    flat: "/work/lynorm-1.webp",
  },
  {
    word: "Business websites",
    t: "Help customers find you",
    mark: "find you",
    d: "People see what you sell, what it costs and where you are. Then they call you, message you or order.",
    get: [
      "Looks good on every phone",
      "Orders and questions come to your WhatsApp",
      "You can change prices and photos yourself",
    ],
    see: ["See Cheezious 3D", "/work/cheezious-3d/"],
    ground: "#f9ae1b",
    text: "#0d1019",
    flat: "/work/cheezious-1.webp",
  },
  {
    word: "AI automation",
    t: "Let AI do the boring work",
    mark: "boring work",
    d: "Some jobs repeat every day, like copying data, writing the same emails or making reports. I build a system that does them for you.",
    get: [
      "Connects your WhatsApp, email and sheets",
      "AI writes the draft, and you say yes or no",
      "Shows you what it did each day",
    ],
    see: ["See Lead Engine", "/work/lead-engine/"],
    ground: "#35b863",
    text: "#0d1019",
    flat: "/work/lead-1.webp",
  },
  {
    word: "Web software",
    t: "Run your work from one screen",
    mark: "one screen",
    d: "Your staff, records, payments and reports in one place. It opens in the browser, on a computer or a phone.",
    get: [
      "Each person has their own login",
      "Fees, bills, receipts and reports",
      "Can work in English and Urdu",
    ],
    see: ["See Al-Asr School System", "/work/school-software/"],
    ground: "#3d8ff0",
    text: "#0d1019",
    flat: "/work/school-1.webp",
  },
  {
    word: "UI/UX design",
    t: "Easy to look at, easy to use",
    mark: "easy to use",
    d: "I draw every screen first and show it to you. You ask for changes, and only then do I write the code.",
    get: [
      "You see the design before I build it",
      "Phone and computer screens together",
      "Short, clear words on every button",
    ],
    see: ["See how I work", "/#steps"],
    ground: "#b3202f",
    text: "#fff4e8",
    flat: "/services/ui.webp",
  },
  {
    word: "Video editing",
    t: "Videos people watch to the end",
    mark: "to the end",
    d: "Send me your raw clips. I cut the slow parts, add captions, music and colour, and send back a video that is ready to post.",
    get: [
      "Reels, Shorts and TikTok videos that start strong",
      "Captions, so people follow it without sound",
      "Nothing to film? I can make the video with AI",
    ],
    see: ["More about video editing", "/video-editing/"],
    ground: "#3a2a86",
    text: "#fff4e8",
    flat: "/services/video.webp",
  },
  {
    word: "Digital marketing",
    t: "Reach people who want to buy",
    mark: "want to buy",
    d: "Your work can be great, and still nobody knows about it. I make the ad, show it to the people who need what you sell, and stop what does not work.",
    get: [
      "Ads on Google, Facebook, Instagram and TikTok",
      "You decide how much to spend",
      "A short report: what you spent and what came back",
    ],
    see: ["More about ads", "/digital-marketing/"],
    ground: "#ff4d79",
    text: "#0d1019",
    flat: "/services/ads.webp",
  },
];
