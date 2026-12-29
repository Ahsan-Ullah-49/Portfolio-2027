"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { calm } from "@/lib/motion";
import {
  gameNames,
  moveNames,
  opening,
  pageNames,
  START,
  type Act,
  type GameName,
  type MoveName,
} from "@/data/agent";
import { keepSeason, readSeason, weatherOf, type Season } from "@/lib/season";
import { shotSrc, work } from "@/data/work";
import { blip, setSound, soundOn, wake } from "@/lib/sounds";
import type { Mood } from "@/three/robot/scene";
import { CallCard, LetterCard } from "./AgentCards";
import { AgentMenu } from "./AgentMenu";
import { askServer, cut, hasServer, makeLocal, type Line, readLines } from "./brain";
import { Robot, type RobotApi } from "./Robot";
import { Go } from "./Shell";
import { findTrick, feeling } from "./tricks";

/** The games are loaded when somebody wants to play. */
const Games = dynamic(() => import("@/games"), {
  ssr: false,
  loading: () => <p className="g-line">One moment...</p>,
});
const KEEP = "enter-talk";

function Show({
  act,
  leave,
  onGame,
  onMove,
}: {
  act: Act;
  leave: () => void;
  onGame: (g: GameName) => void;
  onMove: (m: MoveName) => void;
}) {
  if (act.kind === "project") {
    const p = work.find((w) => w.slug === act.slug);
    return p ? (
      <Go className="talk-card" href={`/work/${p.slug}/`} onClick={leave}>
        <img src={shotSrc(p.shots[0])} width={1800} height={1125} alt="" loading="lazy" />
        <b>{p.name}</b>
        <span>{p.kind}</span>
      </Go>
    ) : null;
  }
  if (act.kind === "page")
    return pageNames[act.path] ? (
      <Go className="talk-page" href={act.path} onClick={leave}>
        {pageNames[act.path]}
      </Go>
    ) : null;
  if (act.kind === "call") return <CallCard about={act.about} />;
  if (act.kind === "game")
    return (
      <button type="button" className="talk-page" onClick={() => onGame(act.game)}>
        Play: {gameNames[act.game]}
      </button>
    );
  if (act.kind === "move")
    return (
      <button type="button" className="talk-page" onClick={() => onMove(act.move)}>
        {moveNames[act.move]} again
      </button>
    );
  return <LetterCard name={act.name} need={act.need} />;
}

/** What he offers first. Every card asks a question for the visitor. */
const first = [
  { t: "See his projects", d: "With pictures", q: "Show me his projects", c: "#7cc0ff" },
  { t: "What can he build?", d: "Websites, software, AI", q: "What can he build?", c: "#ffc24a" },
  { t: "What does it cost?", d: "How the price works", q: "How much does a website cost?", c: "#5fd38c" },
  { t: "Write to Ahsan", d: "I write it with you", q: START, c: "#ff8a4c" },
  { t: "Book a call", d: "Pick a day and time", q: "Book a call", c: "#e8d9b8" },
  { t: "Play a game", d: "Chess, a race and more", q: "Play a game", c: "#f29cae" },
];
/** What he says from the corner, once for each part of the page. */
const calls = [
  ["#services", "I can tell you which one you need.", "wave"],
  [".hire", "I can write the message for you.", "salute"],
] as const;

/** The agent of the site. He stands in the corner. A click, or `ask()` from any part of the page, opens the talk, and he sits down on top of it. */
export function Agent() {
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([{ who: "me", ...opening }]);
  const [mood, setMood] = useState<Mood>("");
  const [typing, setTyping] = useState(false);
  const [live, setLive] = useState(hasServer);
  const [call, setCall] = useState("");
  /** What lies over the talk: the menu, a game, or nothing. */
  const [page, setPage] = useState<"" | "menu" | GameName>("");
  const [season, setSeason] = useState<Season>("off");
  const [loud, setLoud] = useState(true);
  const robot = useRef<RobotApi | null>(null);
  const talk = useRef(lines),
    local = useRef<ReturnType<typeof makeLocal> | null>(null),
    busy = useRef(0),
    turn = useRef(0),
    alive = useRef(true),
    wait = useRef(0),
    ready = useRef(false);
  const root = useRef<HTMLElement>(null),
    box = useRef<HTMLDivElement>(null),
    log = useRef<HTMLDivElement>(null),
    field = useRef<HTMLInputElement>(null),
    key = useRef<HTMLButtonElement>(null);
  const path = usePathname();

  const put = (l: Line) => {
    talk.current = [...talk.current, l];
    setLines(talk.current);
  };
  useEffect(() => {
    try {
      if (lines.length > 1) sessionStorage.setItem(KEEP, JSON.stringify(lines.slice(-24)));
      else if (talk.current.length < 2 && ready.current) sessionStorage.removeItem(KEEP);
    } catch {}
    ready.current = true;
  }, [lines]);
  const send = useCallback(async (raw: string) => {
    const text = cut(raw.trim(), 800);
    if (!text || busy.current) return;
    const mine = (busy.current = ++turn.current);
    put({ who: "you", text });
    clearTimeout(wait.current);
    // Dance, jump, a game: he does that himself, without a server.
    const trick = findTrick(text);
    if (trick) {
      put({ who: "me", text: trick.say, acts: trick.call ? [{ kind: "call", about: "" }] : undefined });
      busy.current = 0;
      setMood("");
      setTyping(false);
      if (trick.game) setPage(trick.game);
      else if (trick.menu) setPage("menu");
      else if (trick.act || trick.move) robot.current?.play((trick.act ?? trick.move)!, true);
      return;
    }
    setPage("");
    setMood("think");
    setTyping(false);
    local.current ??= makeLocal();
    let answer;
    if (hasServer) {
      try {
        answer = await askServer(talk.current);
        if (alive.current) setLive(true);
      } catch {
        if (alive.current) setLive(false);
      }
    }
    // The visitor may have started a new talk in the meantime.
    if (busy.current !== mine) return;
    if (!answer) {
      if (!calm()) await new Promise((r) => setTimeout(r, 750));
      if (busy.current !== mine) return;
      answer = local.current!(text);
    }
    if (!alive.current) return;
    put({ who: "me", ...answer });
    busy.current = 0;
    const felt = feeling(text),
      words = answer.text.split(" ").length;
    const wish = answer.acts?.find((a) => a.kind === "game" || a.kind === "move");
    if (wish?.kind === "move") robot.current?.play(wish.move, true);
    else if (felt) robot.current?.play(felt, true);
    if (wish?.kind === "game") setTimeout(() => alive.current && setPage(wish.game), 1500);
    setMood("talk");
    for (let i = 0; i < Math.min(14, words); i++) setTimeout(blip, i * 95);
    wait.current = window.setTimeout(() => setMood(""), 400 + words * 60);
  }, []);
  const cheer = useCallback(
    (act: Parameters<RobotApi["play"]>[0], pick?: Parameters<RobotApi["play"]>[2]) =>
      robot.current?.play(act, true, pick),
    [],
  );
  const again = () => {
    busy.current = 0;
    local.current = null;
    clearTimeout(wait.current);
    setMood("");
    setPage("");
    robot.current?.play("spin", true);
    talk.current = [{ who: "me", ...opening }];
    setLines(talk.current);
    field.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    alive.current = true;
    setLoud(soundOn());
    setSeason(readSeason());
    // The talk is still there after a new page or a refresh, until the tab is closed.
    try {
      const old = readLines(sessionStorage.getItem(KEEP));
      if (old.length > 1) {
        talk.current = old;
        setLines(old);
      }
    } catch {}
    const hear = (e: Event) => {
      setOpen(true);
      const q = (e as CustomEvent<string>).detail;
      if (q) send(q);
    };
    window.addEventListener("ask-agent", hear);
    return () => {
      alive.current = false;
      clearTimeout(wait.current);
      window.removeEventListener("ask-agent", hear);
    };
  }, [send]);

  // From the corner he waves and says one line when a new part of the page has come to rest on the screen.
  const used = useRef(false);
  useEffect(() => {
    if (open) {
      used.current = true;
      setCall("");
    }
  }, [open]);
  useEffect(() => {
    const said = new Set<string>(),
      parts = calls.flatMap(([s, t, act]) => {
        const el = document.querySelector(s);
        return el ? [[el, t, act] as const] : [];
      });
    // On a phone the bubble would lie on the text of the page, so he only waves from his corner.
    if (!parts.length || innerWidth < 760) return;
    let seen = "",
      since = 0,
      off = 0;
    const look = setInterval(() => {
      const here = parts.find(([el]) => {
          const b = el.getBoundingClientRect();
          return b.top < innerHeight * 0.4 && b.bottom > innerHeight * 0.6;
        }),
        part = here?.[1] ?? "";
      if (part !== seen) {
        seen = part;
        since = performance.now();
        return;
      }
      if (!part || used.current || document.hidden || said.has(part) || performance.now() - since < 1500)
        return;
      said.add(part);
      setCall(part);
      robot.current?.play(here![2]);
      clearTimeout(off);
      off = window.setTimeout(() => setCall(""), 3400);
    }, 500);
    return () => {
      clearInterval(look);
      clearTimeout(off);
      setCall("");
    };
  }, [path]);

  // The newest line comes into view. A long answer shows its beginning.
  useEffect(() => {
    const el = log.current;
    if (!open || !el) return;
    const last = [...el.querySelectorAll<HTMLElement>(".talk")].at(-1);
    if (last)
      el.scrollTo({
        top: lines.length < 2 ? 0 : last.offsetTop - (innerHeight < 800 ? 14 : 76),
        behavior: calm() ? "auto" : "smooth",
      });
  }, [lines, mood, open]);
  useEffect(() => {
    if (!open) return;
    const el = box.current!;
    (matchMedia("(pointer: fine)").matches ? field.current! : el).focus({ preventScroll: true });
    if (talk.current.length < 2) robot.current?.play("wave", true);
    const down = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !el.contains(document.activeElement)) return;
      // The first press goes back to the talk, the second one closes it.
      if (over.current) {
        setPage("");
        el.focus({ preventScroll: true });
      } else shut();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [open]);
  const over = useRef(false);
  over.current = !!page;
  const shut = () => {
    setOpen(false);
    setTyping(false);
    key.current?.focus({ preventScroll: true });
  };
  const leave = () => {
    if (innerWidth < 760) setOpen(false);
  };
  const pick = (q: string) => {
    send(q);
    (matchMedia("(pointer: fine)").matches ? field.current : box.current)?.focus({ preventScroll: true });
  };

  const playGame = (g: GameName) => {
    wake();
    setPage(g);
    box.current?.focus({ preventScroll: true });
  };
  const doMove = (m: MoveName) => {
    wake();
    setPage("");
    // For these two he needs the whole page, so the talk makes room for a moment.
    if (m === "walk" || m === "skate") {
      shut();
      setTimeout(() => robot.current?.play(m, true), 700);
    } else robot.current?.play(m, true);
  };
  const last = lines.at(-1)!,
    fresh = lines.length < 2,
    hint = call || (path === "/contact/" ? "Need help?" : "Ask me");
  return (
    <aside
      ref={root}
      className={`agent ${open ? "is-open" : ""} ${call ? "is-calling" : ""}`}
      aria-label="Agent"
    >
      <div
        ref={box}
        id="agent-box"
        className="agent-box"
        role="dialog"
        aria-label="Talk to Enter, the agent of this site"
        tabIndex={-1}
        inert={!open}
        data-lenis-prevent
      >
        <div className="agent-top">
          <button
            type="button"
            className={`agent-burger ${page ? "is-back" : ""}`}
            aria-expanded={page === "menu"}
            aria-label={page ? "Back to the talk" : "Menu"}
            onClick={() => setPage(page ? "" : "menu")}
          >
            <i />
            <i />
            <i />
          </button>
          <p>
            <b>{page === "menu" ? "Menu" : page ? gameNames[page] : "Enter"}</b>
            <span>
              {page
                ? page === "menu"
                  ? "What shall we do?"
                  : "Enter is watching from above"
                : live
                  ? "AI agent. It can be wrong. An AI service reads this talk."
                  : "Answers prepared by Ahsan"}
            </span>
          </p>
          <button type="button" aria-label="Close" onClick={shut}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 4l12 12M16 4 4 16" />
            </svg>
          </button>
        </div>
        <div
          ref={log}
          className={`agent-log ${fresh ? "is-fresh" : ""}`}
          inert={!!page}
          role="log"
          aria-live="polite"
          tabIndex={0}
          aria-label="The talk"
        >
          {lines.map((l, i) => (
            <div key={i} className={`talk talk-${l.who}`}>
              <p>
                {l.who === "me"
                  ? l.text.split(" ").map((w, n) => (
                      <span key={n} style={{ "--n": n } as CSSProperties}>
                        {w}{" "}
                      </span>
                    ))
                  : l.text}
              </p>
              {!!l.acts?.length && (
                <div
                  className={`talk-acts ${l.acts.filter((a) => a.kind === "project").length > 1 ? "is-row" : ""}`}
                >
                  {l.acts.map((a, n) => (
                    <Show key={n} act={a} leave={leave} onGame={playGame} onMove={doMove} />
                  ))}
                </div>
              )}
            </div>
          ))}
          {fresh && (
            <div className="agent-first">
              {first.map((f) => (
                <button
                  key={f.t}
                  type="button"
                  style={{ "--c": f.c } as CSSProperties}
                  onClick={() => pick(f.q)}
                >
                  <b>{f.t}</b>
                  <span>{f.d}</span>
                </button>
              ))}
            </div>
          )}
          {mood === "think" && (
            <p className="talk talk-wait">
              <i />
              <i />
              <i />
              <span className="sr">Enter is thinking</span>
            </p>
          )}
          {!fresh && mood !== "think" && !!last.chips?.length && (
            <div className="agent-chips">
              {last.chips.map((c) => (
                <button key={c} type="button" onClick={() => pick(c)}>
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="agent-play" role="group" aria-label="Play with Enter" inert={!!page}>
          <button type="button" className="is-games" onClick={() => setPage("menu")}>
            Games
          </button>
          {(["dance", "five", "walk", "flip", "juggle", "love"] as const).map((m) => (
            <button key={m} type="button" onClick={() => doMove(m)}>
              {moveNames[m]}
            </button>
          ))}
        </div>
        <form
          className="agent-form"
          inert={!!page}
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (busy.current) return;
            send(field.current!.value);
            field.current!.value = "";
          }}
        >
          <label className="sr" htmlFor="agent-text">
            Your message to the agent
          </label>
          <input
            ref={field}
            id="agent-text"
            type="text"
            autoComplete="off"
            maxLength={800}
            placeholder="Ask me something"
            enterKeyHint="send"
            onChange={(e) => setTyping(!!e.target.value)}
          />
          <button type="submit" className={typing ? "is-ready" : ""} aria-label="Send">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M19 5v5q0 5-5 5H5m5-5-5 5 5 5" />
            </svg>
          </button>
        </form>
        {page === "menu" ? (
          <AgentMenu
            weather={season}
            loud={loud}
            fresh={fresh}
            onAsk={(q) => {
              setPage("");
              pick(q);
            }}
            onCall={() => {
              setPage("");
              pick("Book a call");
            }}
            onGame={playGame}
            onMove={doMove}
            onWeather={(w) => {
              setSeason(w);
              keepSeason(w);
              const next = weatherOf(w);
              robot.current?.play(
                next === "winter"
                  ? "shiver"
                  : next === "summer"
                    ? "cool"
                    : next === "rain"
                      ? "umbrella"
                      : "yes",
                true,
              );
            }}
            onSound={() => {
              setSound(!loud);
              setLoud(!loud);
              if (!loud) wake();
            }}
            onNew={again}
          />
        ) : (
          page && (
            <div className="agent-page agent-game" data-lenis-prevent>
              <Games key={page} game={page} cheer={cheer} />
            </div>
          )
        )}
      </div>
      <Robot
        ref={key}
        api={robot}
        mood={mood || (typing ? "listen" : "")}
        weather={weatherOf(season)}
        open={open}
        calling={!!call}
        onOpen={() => {
          wake();
          setOpen(true);
        }}
      />
      <p className="agent-call" aria-hidden="true">
        {hint}
      </p>
    </aside>
  );
}
