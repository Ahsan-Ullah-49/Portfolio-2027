import type { Weather } from "@/three/robot/props";

/** What the visitor chose. `auto` follows the year in Okara. */
export type Season = "auto" | "off" | Exclude<Weather, "">;
const KEY = "enter-weather",
  all: Season[] = ["auto", "winter", "summer", "rain", "off"];

export function readSeason(): Season {
  try {
    const s = localStorage.getItem(KEY) as Season;
    return all.includes(s) ? s : "auto";
  } catch {
    return "auto";
  }
}
export function keepSeason(s: Season) {
  try {
    localStorage.setItem(KEY, s);
  } catch {}
}
/** Cold from November to February, hot from May to September. */
export function weatherOf(s: Season, month = new Date().getMonth()): Weather {
  if (s === "off") return "";
  if (s !== "auto") return s;
  return month > 9 || month < 2 ? "winter" : month > 3 && month < 9 ? "summer" : "";
}
