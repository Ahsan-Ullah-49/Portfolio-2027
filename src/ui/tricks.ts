import type { ActName } from "@/three/robot/acts";

/** The keys under the talk. `game` is rock, paper, scissors. */
export const games: { name: string; act: ActName | "game" }[] = [
  { name: "Dance", act: "dance" },
  { name: "High five", act: "five" },
  { name: "Rock paper scissors", act: "game" },
  { name: "Juggle", act: "juggle" },
  { name: "Flip", act: "flip" },
  { name: "Hug", act: "love" },
];

/** Things a visitor can ask him to do. He does them at once. */
const tricks: { ask: RegExp; act: ActName; say: string; game?: boolean }[] = [
  { ask: /\b(dance|dancing|nacho|naacho)\b/i, act: "dance", say: "Finally, somebody asked. Music, please." },
  {
    ask: /\b(rock,? paper|scissors|play a game|let'?s play|play with me|game khel)/i,
    act: "shake",
    say: "I am ready. Pick one.",
    game: true,
  },
  { ask: /\bhigh[- ]?five\b/i, act: "five", say: "Up here. Click on me to hit my hand." },
  { ask: /\bjuggl/i, act: "juggle", say: "Three keys from my own keyboard. Look." },
  { ask: /\b(back ?flip|flip|somersault)\b/i, act: "flip", say: "Stand back a little." },
  { ask: /\b(jump|hop)\b/i, act: "hop", say: "Like this?" },
  { ask: /\bspin\b/i, act: "spin", say: "Round we go." },
  { ask: /\bhug\b/i, act: "love", say: "Come here." },
  { ask: /\bpeek ?a ?boo\b/i, act: "boo", say: "Where am I?" },
  { ask: /\bwave\b/i, act: "wave", say: "Hello there." },
];
export const findTrick = (text: string) =>
  // A long message is a real question, even when one of these words is in it.
  text.split(/\s+/).length <= 7 ? tricks.find((t) => t.ask.test(text)) : undefined;

/** How he feels about a message, shown while he answers it. */
export function feeling(text: string): ActName | "" {
  if (/\b(thank|thanks|thank you|shukria|love|cute|amazing|awesome|great|wow|zabardast|kamal)\b/i.test(text))
    return "love";
  if (/\b(bad|ugly|stupid|useless|boring|bakwas)\b/i.test(text)) return "lose";
  if (/^\W*(hi|hello|hey|salam|assalam|aoa)\b/i.test(text)) return "wave";
  if (/\b(bye|goodbye|khuda hafiz|allah hafiz)\b/i.test(text)) return "bow";
  return "";
}
