"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { play as sound } from "@/lib/sounds";
import { calm } from "@/lib/motion";
import {
  BISHOP,
  field,
  inCheck,
  KING,
  KNIGHT,
  moves,
  play,
  QUEEN,
  read,
  result,
  ROOK,
  sign,
  think,
  type Move,
  type Position,
} from "./chess";
import type { Cheer } from ".";

const NAMES = ["", "pawn", "knight", "bishop", "rook", "queen", "king"];
const FOOT = "M10 36v-3.500l2.500-2h15l2.500 2V36z";
const ART = [
  "",
  "M20 8a5.500 5.500 0 0 1 3.300 9.900c.500 4.500 2.200 8 4.200 11.600h-15c2-3.600 3.700-7.100 4.200-11.600A5.500 5.500 0 0 1 20 8z",
  "M13 29.500c0-6.500 6-8.500 6.300-13L13 19.800 9.500 17l5.300-8.300L16 4.500l3.700 3c7.800 1.800 10.300 9 8.800 22z",
  "M20 4.500c5.500 5 7.200 9.500 5 13.500l-2.500 3 3.500 8.500H14l3.500-8.500-2.500-3c-2.200-4-.500-8.500 5-13.500zM20 9.500v6M17.300 12.500h5.400",
  "M10.500 7h4.300v3.500h3V7h4.400v3.500h3V7h4.300v8l-3 2.700 1 11.800h-15l1-11.800-3-2.700z",
  "M7.500 11l6 7.500L15 7l5 10 5-10 1.500 11.500 6-7.500-4.300 18.500H11.800z",
  "M18 3.500h4v3h3v3.800h-3v3.500c6.500-3 11.500 1.500 9.300 7.200l-3.800 8.500h-15l-3.800-8.500c-2.200-5.700 2.800-10.200 9.300-7.200v-3.500h-3V6.500h3z",
];
const Piece = ({ p }: { p: number }) => (
  <svg viewBox="3.5 3.5 33 33" className={p > 0 ? "is-white" : "is-black"} aria-hidden="true">
    <path d={FOOT} />
    <path d={ART[Math.abs(p)]} />
  </svg>
);
const FIELDS = Array.from({ length: 64 }, (_, i) => (i >> 3) * 16 + (i & 7));

/** Chess against the robot, or for two people on one screen. The visitor has white. */
export function Chess({ cheer }: { cheer: Cheer }) {
  const [alone, setAlone] = useState(true);
  const [past, setPast] = useState<Position[]>(() => [read()]);
  const [last, setLast] = useState<Move[]>([]);
  const [from, setFrom] = useState(-1);
  const [ask, setAsk] = useState<Move[] | null>(null);
  const p = past.at(-1)!,
    seen = useMemo(() => past.map(sign), [past]),
    end = useMemo(() => result(p, seen), [p, seen]),
    can = useMemo(() => (end ? [] : moves(p)), [p, end]),
    check = useMemo(() => inCheck(p), [p]),
    his = alone && p.turn < 0,
    ways = from < 0 ? [] : can.filter((m) => m.from === from),
    clock = useRef(0);

  const go = (m: Move) => {
    const next = play(p, m);
    setPast((x) => [...x, next]);
    setLast((x) => [...x, m]);
    setFrom(-1);
    setAsk(null);
    sound(m.take ? "pop" : "tick");
    const over = result(next, [...seen, sign(next)]);
    if (over === "mate") cheer(alone && p.turn > 0 ? "lose" : "win");
    else if (over) cheer("bow");
    else if (alone && p.turn > 0 && Math.abs(m.take) >= ROOK) cheer("shock");
    else if (alone && p.turn < 0 && Math.abs(m.take) >= ROOK) cheer("giggle");
  };
  // He looks at the board for a moment before he moves.
  useEffect(() => {
    if (!his || end) return;
    clock.current = window.setTimeout(
      () => {
        const m = think(p);
        if (m) go(m);
      },
      calm() ? 200 : 750,
    );
    return () => clearTimeout(clock.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, his, end]);

  const tap = (at: number) => {
    if (his || end) return;
    const here = ways.filter((m) => m.to === at);
    if (here.length > 1) return setAsk(here);
    if (here.length) return go(here[0]);
    setAsk(null);
    setFrom(p.board[at] * p.turn > 0 && at !== from ? at : -1);
  };
  const back = () => {
    // Against him, a step back takes his move and the visitor's.
    const n = alone && p.turn > 0 ? 2 : 1;
    clearTimeout(clock.current);
    setPast((x) => (x.length > n ? x.slice(0, -n) : x.slice(0, 1)));
    setLast((x) => x.slice(0, -n));
    setFrom(-1);
    setAsk(null);
  };
  const fresh = (one = alone) => {
    setAlone(one);
    setPast([read()]);
    setLast([]);
    setFrom(-1);
    setAsk(null);
  };
  const side = (t: number) => (alone ? (t > 0 ? "You" : "I") : t > 0 ? "White" : "Black"),
    line =
      end === "mate"
        ? `Mate. ${side(-p.turn)} ${side(-p.turn) === "You" || side(-p.turn) === "I" ? "win" : "wins"}.`
        : end === "stale"
          ? "No move is left. A draw."
          : end
            ? "A draw."
            : `${his ? "Let me think..." : alone ? "Your move." : `${side(p.turn)} to move.`}${check ? " Check!" : ""}`,
    m = last.at(-1),
    lost = (s: number) =>
      last.flatMap((x) => (x.take * s > 0 ? [x.take] : [])).sort((a, b) => Math.abs(b) - Math.abs(a));
  return (
    <div className="g-chess">
      <div className="g-switch" role="group" aria-label="Who plays">
        {[true, false].map((one) => (
          <button key={String(one)} type="button" aria-pressed={alone === one} onClick={() => fresh(one)}>
            {one ? "Against Enter" : "Two people"}
          </button>
        ))}
      </div>
      <p className="g-lost" aria-hidden="true">
        {lost(1).map((x, i) => (
          <Piece key={i} p={x} />
        ))}
      </p>
      <div className="g-board">
        {FIELDS.map((at) => {
          const piece = p.board[at],
            way = ways.find((x) => x.to === at);
          return (
            <button
              key={at}
              type="button"
              className={[
                ((at >> 4) + (at & 7)) % 2 ? "is-dark" : "",
                at === from ? "is-from" : "",
                way ? (piece ? "is-take" : "is-way") : "",
                m && (m.from === at || m.to === at) ? "is-last" : "",
                check && piece === KING * p.turn ? "is-check" : "",
              ].join(" ")}
              onClick={() => tap(at)}
              aria-label={`${field(at)}, ${piece ? `${piece > 0 ? "white" : "black"} ${NAMES[Math.abs(piece)]}` : "empty"}${way ? ", you can go here" : ""}`}
            >
              {!!piece && <Piece p={piece} />}
            </button>
          );
        })}
        {ask && (
          <div className="g-ask" role="group" aria-label="What should the pawn become?">
            {[QUEEN, ROOK, BISHOP, KNIGHT].map((k) => {
              const it = ask.find((x) => Math.abs(x.become) === k)!;
              return (
                <button key={k} type="button" aria-label={NAMES[k]} onClick={() => go(it)}>
                  <Piece p={it.become} />
                </button>
              );
            })}
          </div>
        )}
      </div>
      <p className="g-lost" aria-hidden="true">
        {lost(-1).map((x, i) => (
          <Piece key={i} p={x} />
        ))}
      </p>
      <p className="g-line" aria-live="polite">
        {line}
        {m && (
          <span>
            {field(m.from)} to {field(m.to)}
          </span>
        )}
      </p>
      <div className="g-two">
        <button type="button" onClick={back} disabled={!last.length || (his && !end)}>
          Take back
        </button>
        <button type="button" onClick={() => fresh()} disabled={!last.length}>
          New game
        </button>
      </div>
    </div>
  );
}
