"use client";
import { useEffect, useRef, useState } from "react";
import { play } from "@/lib/sounds";
import { best } from "./best";
import type { Cheer } from ".";

const KEYS = [..."ENTRKYCODEAU"],
  LONG = 30;
type Guest = { at: number; good: boolean; id: number };

/** Bugs come out from under the keys of a keyboard. A visitor hits them, and leaves the coffee alone. */
export function Bugs({ cheer }: { cheer: Cheer }) {
  const [on, setOn] = useState(false);
  const [left, setLeft] = useState(LONG);
  const [score, setScore] = useState(0);
  const [top, setTop] = useState(0);
  const [guest, setGuest] = useState<Guest | null>(null);
  const [hit, setHit] = useState(-1);
  const [line, setLine] = useState("Hit the bugs. Do not spill the coffee.");
  const now = useRef({ score: 0, left: 0, id: 0 }),
    clocks = useRef<number[]>([]);
  useEffect(() => {
    setTop(best("bugs"));
    return () => clocks.current.forEach(clearTimeout);
  }, []);

  const start = () => {
    const s = now.current;
    clocks.current.forEach(clearTimeout);
    Object.assign(s, { score: 0, left: LONG });
    setScore(0);
    setLeft(LONG);
    setOn(true);
    setLine("Go!");
    cheer("search");
    let last = -1;
    const next = () => {
      const gone = 1 - s.left / LONG;
      let at = last;
      while (at === last) at = Math.floor(Math.random() * KEYS.length);
      last = at;
      setGuest({ at, good: Math.random() < 0.18, id: ++s.id });
      clocks.current[0] = window.setTimeout(next, 980 - gone * 470);
    };
    const second = () => {
      setLeft(--s.left);
      if (s.left > 0) {
        clocks.current[1] = window.setTimeout(second, 1000);
        return;
      }
      clearTimeout(clocks.current[0]);
      const old = best("bugs"),
        record = s.score > old;
      setOn(false);
      setGuest(null);
      setTop(best("bugs", Math.max(s.score, 0)));
      setLine(record ? `${s.score} bugs. A new record.` : `${s.score} bugs. The code is clean for today.`);
      cheer(record ? "win" : s.score > 12 ? "clap" : "yes");
    };
    clocks.current[0] = window.setTimeout(next, 500);
    clocks.current[1] = window.setTimeout(second, 1000);
  };
  const tap = (i: number) => {
    if (!on) return;
    if (guest?.at !== i) return play("tick");
    const s = now.current;
    s.score = Math.max(0, s.score + (guest.good ? -2 : 1));
    setScore(s.score);
    setGuest(null);
    setHit(i);
    clocks.current[2] = window.setTimeout(() => setHit(-1), 260);
    play(guest.good ? "ouch" : "pop");
    setLine(guest.good ? "That was my coffee. Minus two." : "Got it.");
    if (guest.good) cheer("cross");
  };
  return (
    <div className="g-bugs">
      <div className="g-facts">
        <p>
          Points <b>{score}</b>
        </p>
        <p>
          Time <b>{left}</b>
        </p>
        <p>
          Best <b>{top}</b>
        </p>
      </div>
      <div className="g-keys">
        {KEYS.map((k, i) => {
          const here = guest?.at === i ? guest : null;
          return (
            <button
              key={i}
              type="button"
              className={`${here ? "is-up" : ""} ${hit === i ? "is-hit" : ""}`}
              onPointerDown={() => tap(i)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !e.repeat && tap(i)}
              aria-label={here ? (here.good ? "Coffee" : "Bug") : `Key ${k}`}
            >
              <span aria-hidden="true">{k}</span>
              {here && (
                <svg
                  key={here.id}
                  viewBox="0 0 40 40"
                  className={here.good ? "is-cup" : "is-bug"}
                  aria-hidden="true"
                >
                  {here.good ? (
                    <path d="M8 15h20v12a7 7 0 0 1-7 7h-6a7 7 0 0 1-7-7zM28 18h3a4 4 0 0 1 0 9h-3M14 5q-3 3 0 6M22 5q-3 3 0 6" />
                  ) : (
                    <>
                      <path d="M12 16 5 12M11 23H4M13 30l-6 5M28 16l7-4M29 23h7M27 30l6 5M16 9l-3-5M24 9l3-5" />
                      <ellipse cx="20" cy="23" rx="9.500" ry="12" />
                      <circle cx="20" cy="11" r="5.500" />
                      <path d="M20 16v18" />
                    </>
                  )}
                </svg>
              )}
            </button>
          );
        })}
      </div>
      <p className="g-line" aria-live="polite">
        {line}
      </p>
      <button type="button" className="g-main" onClick={start} disabled={on}>
        {left < LONG ? "Play again" : "Start"}
      </button>
    </div>
  );
}
