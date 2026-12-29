/** His way so far. Each step is a patch that the needle sews onto the cloth. It shows a picture, or the tiles of its tools. */
type Step = {
  t: string;
  d: string;
  ground: string;
  text: string;
  pic?: string;
  tiles?: string[];
  see?: [label: string, href: string];
};
export const path: Step[] = [
  // His certificate goes here: pic: "/me/certificate.webp" in place of the tiles.
  {
    t: "Bano Qabil",
    d: "I learned web development here and got my certificate.",
    ground: "#ffc24a",
    text: "#0d1019",
    tiles: ["html", "css", "javascript"],
  },
  {
    t: "3D websites",
    d: "I have built many 3D websites and landing pages. This site is one of them.",
    ground: "#1c46c6",
    text: "#fff4e8",
    pic: "/me/site-3d.webp",
  },
  {
    t: "LYNORM",
    d: "I started a small remote studio with a partner.",
    ground: "#ff6b2c",
    text: "#0d1019",
    pic: "/work/lynorm-1.webp",
    see: ["See LYNORM", "/work/lynorm/"],
  },
  {
    t: "Al-Asr School System",
    d: "I built school software with attendance, fees and WhatsApp messages.",
    ground: "#1c2750",
    text: "#fff4e8",
    pic: "/work/school-1.webp",
    see: ["See the software", "/work/school-software/"],
  },
  {
    t: "Now",
    d: "I am studying AI at Bano Qabil, and I am open to new work.",
    ground: "#35b863",
    text: "#0d1019",
    tiles: ["python", "n8n", "whatsapp"],
    see: ["Write to me", "/contact/"],
  },
];
