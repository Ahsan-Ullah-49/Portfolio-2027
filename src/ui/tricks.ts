import type { GameName, MoveName } from "@/data/agent";
import type { ActName } from "@/three/robot/acts";

/** What a short wish leads to: an act, a game, the menu, or the card for a call. */
type Trick = {
  ask: RegExp;
  say: string;
  act?: ActName;
  move?: MoveName;
  game?: GameName;
  menu?: boolean;
  call?: boolean;
};
const tricks: Trick[] = [
  { ask: /\b(chess|shatranj)\b/i, game: "chess", say: "You have white. Please be gentle." },
  { ask: /\b(rock,? paper|scissors|stone paper)/i, game: "hands", say: "I am ready. Five points win." },
  { ask: /\b(race|racing|car game|gaari)\b/i, game: "race", say: "Start your engine." },
  { ask: /\bbug (hunt|game)|\bhit the bugs\b/i, game: "bugs", say: "There are bugs under my keys. Help me." },
  {
    ask: /\b(tic[- ]?tac[- ]?toe|three in a row|noughts)\b/i,
    game: "three",
    say: "Orange is yours. You begin.",
  },
  { ask: /\b(games?|play with me|let'?s play|khel\w*)\b/i, menu: true, say: "I know five games. Pick one." },
  {
    ask: /\b((book|schedule|arrange|plan|set up|fix) (a |an )?(\w+ )?(call|meeting|appointment)|appointment|call (chahiye|karni|book))\b/i,
    call: true,
    say: "Good idea. Pick a day and a time. Ahsan confirms it himself.",
  },
  { ask: /\b(dance|dancing|nacho|naacho)\b/i, move: "dance", say: "Finally, somebody asked. Music, please." },
  { ask: /\bhigh[- ]?five\b/i, move: "five", say: "Up here. Click on me to hit my hand." },
  { ask: /\bjuggl/i, move: "juggle", say: "Three keys from my own keyboard. Look." },
  { ask: /\b(back ?flip|flip|somersault)\b/i, move: "flip", say: "Stand back a little." },
  { ask: /\b(jump|hop)\b/i, move: "hop", say: "Like this?" },
  { ask: /\bspin\b/i, move: "spin", say: "Round we go." },
  { ask: /\bhug\b/i, move: "love", say: "Come here." },
  { ask: /\b(snow ?ball|snow)\b/i, move: "snow", say: "Watch out!" },
  { ask: /\b(tea|chai|coffee|drink)\b/i, move: "drink", say: "One moment, my cup is still full." },
  { ask: /\b(skate|skateboard)\b/i, move: "skate", say: "Hold my scarf." },
  { ask: /\b(umbrella|fly)\b/i, move: "umbrella", say: "I hope the wind is kind today." },
  { ask: /\b(moon ?walk|walk)\b/i, move: "walk", say: "I learned this at night, when nobody looked." },
  { ask: /\bpeek ?a ?boo\b/i, act: "boo", say: "Where am I?" },
  { ask: /\bwave\b/i, move: "wave", say: "Hello there." },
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
