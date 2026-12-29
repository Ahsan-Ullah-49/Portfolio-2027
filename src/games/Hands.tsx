"use client";
import { useEffect, useRef, useState } from "react";
import type { Throw } from "@/three/robot/acts";
import { calm } from "@/lib/motion";
import type { Cheer } from ".";

const throws: Throw[] = ["rock", "paper", "scissors"],
  beats: Record<Throw, Throw> = { rock: "scissors", paper: "rock", scissors: "paper" },
  GOAL = 5;
const art: Record<Throw, string> = {
  rock: "M8 28 6 19l6-9 11-3 9 6 3 9-5 8-13 2zM12 10l5 7 6-10M17 17l-3 13M17 17l15 5",
  paper: "M10 5h15l6 6v24H10zM25 5v6h6M15 17h11M15 22h11M15 27h7",
  scissors:
    "M12 6l13 20M28 6 15 26M15 26a4.500 4.500 0 1 1-6 3 4.500 4.500 0 0 1 6-3zM25 26a4.500 4.500 0 1 0 6 3 4.500 4.500 0 0 0-6-3z",
};
const Sign = ({ of }: { of: Throw }) => (
  <svg viewBox="0 0 40 40" aria-hidden="true">
    <path d={art[of]} />
  </svg>
);

/** Rock, paper, scissors against the robot. He shakes his fist three times and then shows his hand. Five points win. */
export function Hands({ cheer }: { cheer: Cheer }) {
  const [score, setScore] = useState({ you: 0, me: 0 });
  const [shown, setShown] = useState<{ you?: Throw; me?: Throw }>({});
  const [line, setLine] = useState("Pick one. Who gets five points first?");
  const [wait, setWait] = useState(false);
  const clocks = useRef<number[]>([]);
  useEffect(() => () => clocks.current.forEach(clearTimeout), []);
  const over = Math.max(score.you, score.me) >= GOAL;

  const pick = (yours: Throw) => {
    const mine = throws[Math.floor(Math.random() * 3)],
      won = beats[yours] === mine,
      lost = beats[mine] === yours,
      next = { you: score.you + +won, me: score.me + +lost },
      end = Math.max(next.you, next.me) >= GOAL;
    setWait(true);
    setShown({ you: yours });
    setLine("One, two, three...");
    cheer("shake", mine);
    clocks.current = [
      window.setTimeout(
        () => {
          setScore(next);
          setShown({ you: yours, me: mine });
          setLine(
            end
              ? won
                ? "Five points. You win the game."
                : "Five points for me. I win the game."
              : won
                ? "Your point."
                : lost
                  ? "My point."
                  : "The same. Nobody gets a point.",
          );
          setWait(false);
        },
        calm() ? 400 : 1750,
      ),
      window.setTimeout(() => cheer(won ? "lose" : lost ? "win" : "giggle"), 2600),
    ];
  };
  const again = () => {
    setScore({ you: 0, me: 0 });
    setShown({});
    setLine("Pick one. Who gets five points first?");
  };
  return (
    <div className="g-hands">
      <div className="g-score">
        {(["you", "me"] as const).map((w) => (
          <p key={w}>
            <span>{w === "you" ? "You" : "Enter"}</span>
            <b key={score[w]}>{score[w]}</b>
            <i aria-hidden="true">
              {Array.from({ length: GOAL }, (_, i) => (
                <u key={i} className={i < score[w] ? "is-on" : ""} />
              ))}
            </i>
          </p>
        ))}
      </div>
      <div className={`g-table ${wait ? "is-shaking" : ""}`} aria-hidden="true">
        <span>{shown.you && <Sign of={wait ? "rock" : shown.you} />}</span>
        <span>{(shown.me || wait) && <Sign of={shown.me && !wait ? shown.me : "rock"} />}</span>
      </div>
      <p className="g-line" aria-live="polite">
        {line}
      </p>
      {over && !wait ? (
        <button type="button" className="g-main" onClick={again}>
          Play again
        </button>
      ) : (
        <div className="g-picks">
          {throws.map((t) => (
            <button key={t} type="button" disabled={wait} onClick={() => pick(t)}>
              <Sign of={t} />
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
