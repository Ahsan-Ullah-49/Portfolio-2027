/** `on` is readable on `main`, and `dark` is the same colour in the shade. */
export type Paint = { main: string; dark: string; on: string };
export type Art = "cube" | "shop" | "bars" | "flow" | "robot" | "pen" | "film" | "horn";
type Need = {
  /** The name on the stamp. */ t: string;
  /** How it reads after "I need". */ say: string;
  /** Goes into the message. The back end in `agent/mail.mjs` knows the same words. */ word: string;
  art: Art;
  /** The colour of the stamp and of the room. */ paint: Paint;
};
/** The choices of the contact form. Each one is a stamp that goes on the letter. */
export const needs: Need[] = [
  {
    t: "3D website",
    say: "a 3D website",
    word: "3D website",
    art: "cube",
    paint: { main: "#2c56d3", dark: "#122a75", on: "#fbf7f0" },
  },
  {
    t: "Business website",
    say: "a business website",
    word: "Business website",
    art: "shop",
    paint: { main: "#ff6b2c", dark: "#8a2f08", on: "#0d1019" },
  },
  {
    t: "Web software",
    say: "web software",
    word: "Web software",
    art: "bars",
    paint: { main: "#1c7449", dark: "#0a3a24", on: "#fbf7f0" },
  },
  {
    t: "AI automation",
    say: "AI automation",
    word: "AI automation",
    art: "flow",
    paint: { main: "#b8283b", dark: "#5c0f1b", on: "#fbf7f0" },
  },
  {
    t: "AI agent",
    say: "an AI agent",
    word: "AI agent (RAG)",
    art: "robot",
    paint: { main: "#2a3354", dark: "#0a0d16", on: "#fbf7f0" },
  },
  {
    t: "Design only",
    say: "a design",
    word: "UI/UX design",
    art: "pen",
    paint: { main: "#f3b431", dark: "#7a4b00", on: "#0d1019" },
  },
  {
    t: "Video editing",
    say: "video editing",
    word: "Video editing",
    art: "film",
    paint: { main: "#4a37a0", dark: "#21155c", on: "#fbf7f0" },
  },
  {
    t: "Digital marketing",
    say: "digital marketing",
    word: "Digital marketing",
    art: "horn",
    paint: { main: "#ff4d79", dark: "#8c1537", on: "#0d1019" },
  },
];
