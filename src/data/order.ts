/** `on` is readable on `main`, and `dark` is the same colour in the shade. */
export type Paint = { main: string; dark: string; on: string };
/** The choices of the contact form. `word` goes into the message, and the back end in `agent/mail.mjs` knows the same words. `art` is the drawing on the screen beside the form, and `paint` is the colour of the room. */
export const needs: { t: string; word: string; art: number; paint: Paint }[] = [
  { t: "3D website", word: "3D website", art: 0, paint: { main: "#2c56d3", dark: "#122a75", on: "#fbf7f0" } },
  {
    t: "Business website",
    word: "Business website",
    art: 1,
    paint: { main: "#ff6b2c", dark: "#8a2f08", on: "#0d1019" },
  },
  {
    t: "Web software",
    word: "Web software",
    art: 3,
    paint: { main: "#1c7449", dark: "#0a3a24", on: "#fbf7f0" },
  },
  {
    t: "AI automation",
    word: "AI automation",
    art: 2,
    paint: { main: "#b8283b", dark: "#5c0f1b", on: "#fbf7f0" },
  },
  {
    t: "AI agent (RAG)",
    word: "AI agent (RAG)",
    art: 5,
    paint: { main: "#20263a", dark: "#0a0d16", on: "#fbf7f0" },
  },
  {
    t: "Design only",
    word: "UI/UX design",
    art: 4,
    paint: { main: "#f3b431", dark: "#7a4b00", on: "#0d1019" },
  },
  {
    t: "Video editing",
    word: "Video editing",
    art: 6,
    paint: { main: "#17a39b", dark: "#064c48", on: "#0d1019" },
  },
  {
    t: "Digital marketing",
    word: "Digital marketing",
    art: 7,
    paint: { main: "#8c2f5b", dark: "#46122b", on: "#fbf7f0" },
  },
];
