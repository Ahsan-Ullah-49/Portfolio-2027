"use client";
import { useEffect, useRef, useState } from "react";
import { play } from "@/lib/sounds";
import type { Cheer } from ".";

type Who = "" | "you" | "me";
const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
const row = (b: Who[]) => LINES.find(([x, y, z]) => b[x] && b[x] === b[y] && b[y] === b[z]);
const free = (b: Who[]) => b.flatMap((w, i) => (w ? [] : [i]));
/** How good the board is for him when both play well. */
function worth(b: Who[], turn: Who): number {
  const line = row(b);
  if (line) return b[line[0]] === "me" ? 10 : -10;
  const open = free(b);
  if (!open.length) return 0;
  const all = open.map((i) => worth(b.with(i, turn), turn === "me" ? "you" : "me") * 0.9);
  return turn === "me" ? Math.max(...all) : Math.min(...all);
}
/** He plays well, and now and then he dreams, so a visitor can win. */
function choose(b: Who[]) {
  const open = free(b);
  if (Math.random() < 0.28) return open[Math.floor(Math.random() * open.length)];
  const all = open.map((i) => ({ i, v: worth(b.with(i, "me"), "you") })),
    top = Math.max(...all.map((x) => x.v)),
    near = all.filter((x) => x.v === top);
  return near[Math.floor(Math.random() * near.length)].i;
}

export function Three({ cheer }: { cheer: Cheer }) {
  const [b, setB] = useState<Who[]>(Array(9).fill(""));
  const [turn, setTurn] = useState<Who>("you");
  const [score, setScore] = useState({ you: 0, me: 0 });
  const starts = useRef<Who>("you"),
    clock = useRef(0);
  const line = row(b),
    full = !free(b).length,
    over = !!line || full;
  useEffect(() => () => clearTimeout(clock.current), []);

  const put = (i: number, who: "you" | "me", from = b) => {
    const next = from.with(i, who),
      won = row(next);
    setB(next);
    setTurn(who === "you" ? "me" : "you");
    play(who === "you" ? "pop" : "tick");
    if (won) {
      setScore((s) => ({ ...s, [who]: s[who] + 1 }));
      cheer(who === "you" ? "lose" : "win");
    } else if (!free(next).length) cheer("giggle");
    else if (who === "you") clock.current = window.setTimeout(() => put(choose(next), "me", next), 650);
  };
  const again = () => {
    // The first move changes sides with every game.
    starts.current = starts.current === "you" ? "me" : "you";
    const empty = Array<Who>(9).fill("");
    setB(empty);
    setTurn(starts.current);
    if (starts.current === "me")
      clock.current = window.setTimeout(() => put(choose(empty), "me", empty), 500);
  };
  return (
    <div className="g-three">
      <p className="g-line" aria-live="polite">
        {line
          ? b[line[0]] === "you"
            ? "Three in a row. You win."
            : "Three in a row for me."
          : full
            ? "Full, and nobody won."
            : turn === "you"
              ? "Your turn. Orange is yours."
              : "My turn..."}
        <span>
          You {score.you}, Enter {score.me}
        </span>
      </p>
      <div className="g-nine">
        {b.map((w, i) => (
          <button
            key={i}
            type="button"
            className={`${w && `is-${w}`} ${line?.includes(i) ? "is-line" : ""}`}
            disabled={!!w || over || turn !== "you"}
            onClick={() => put(i, "you")}
            aria-label={`Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}${w === "you" ? ", yours" : w === "me" ? ", his" : ", empty"}`}
          >
            <i />
          </button>
        ))}
      </div>
      <button type="button" className="g-main" onClick={again} disabled={!over}>
        Next game
      </button>
    </div>
  );
}
