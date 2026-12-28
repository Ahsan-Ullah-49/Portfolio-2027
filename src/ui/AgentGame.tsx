"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { Throw } from "@/three/robot/acts";
import { calm } from "@/lib/motion";
import type { RobotApi } from "./Robot";

const throws: Throw[] = ["rock", "paper", "scissors"];
const beats: Record<Throw, Throw> = { rock: "scissors", paper: "rock", scissors: "paper" };

/** Rock, paper, scissors against the robot. He shakes his fist three times and then shows his hand. */
export function Game({ robot }: { robot: RefObject<RobotApi | null> }) {
  const [score, setScore] = useState({ you: 0, me: 0 });
  const [line, setLine] = useState("Rock, paper or scissors? Pick one.");
  const [wait, setWait] = useState(false);
  const clocks = useRef<number[]>([]);
  useEffect(() => () => clocks.current.forEach(clearTimeout), []);
  // The result can be longer than the question. It stays in view.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const log = box.current?.parentElement;
    log?.scrollTo({ top: log.scrollHeight, behavior: calm() ? "auto" : "smooth" });
  }, [line]);

  const pick = (yours: Throw) => {
    const mine = throws[Math.floor(Math.random() * 3)],
      won = beats[yours] === mine,
      lost = beats[mine] === yours,
      next = { you: score.you + +won, me: score.me + +lost };
    setWait(true);
    setLine("One, two, three...");
    robot.current?.play("shake", true, mine);
    clocks.current = [
      window.setTimeout(
        () => {
          setScore(next);
          setLine(
            `I have ${mine}. ${won ? "You win" : lost ? "I win" : "Nobody wins"}. You ${next.you}, me ${next.me}. Again?`,
          );
          setWait(false);
        },
        calm() ? 400 : 1900,
      ),
      window.setTimeout(() => robot.current?.play(won ? "lose" : lost ? "win" : "giggle", true), 2700),
    ];
  };
  return (
    <div ref={box} className="agent-game">
      <p aria-live="polite">{line}</p>
      <div>
        {throws.map((t) => (
          <button key={t} type="button" disabled={wait} onClick={() => pick(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
    </div>
  );
}
