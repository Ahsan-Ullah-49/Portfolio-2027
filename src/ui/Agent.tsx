"use client";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { site, whatsappLink } from "@/data/site";
import { calm } from "@/lib/motion";
import { opening, pageNames, START, type Act } from "@/data/agent";
import { shotSrc, work } from "@/data/work";
import { blip, setSound, soundOn, wake } from "@/lib/sounds";
import type { ActName } from "@/three/robot/acts";
import type { Mood } from "@/three/robot/scene";
import { Game } from "./AgentGame";
import { askServer, cut, hasServer, makeLocal, type Line } from "./brain";
import { Robot, type RobotApi } from "./Robot";
import { Go } from "./Shell";
import { findTrick, feeling, games } from "./tricks";

const letter = (name: string, need: string) => `Hello Ahsan, this is ${name}.\n\n${need}`;

function Show({ act, leave }: { act: Act; leave: () => void }) {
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
  const text = letter(act.name, act.need);
  return (
    <div className="talk-letter">
      <p>{text}</p>
      <div>
        <a href={whatsappLink(text)} target="_blank" rel="noreferrer">
          Send on WhatsApp
        </a>
        <a
          href={`mailto:${site.email}?subject=${encodeURIComponent(`From ${act.name}, through your portfolio`)}&body=${encodeURIComponent(text)}`}
        >
          Send by email
        </a>
      </div>
    </div>
  );
}

/** What he offers first. Every card asks a question for the visitor. */
const first = [
  { t: "See his projects", d: "With pictures", q: "Show me his projects", c: "#7cc0ff" },
  { t: "What can he build?", d: "Websites, software, AI", q: "What can he build?", c: "#ffc24a" },
  { t: "What does it cost?", d: "How the price works", q: "How much does a website cost?", c: "#5fd38c" },
  { t: "Write to Ahsan", d: "I write it with you", q: START, c: "#ff8a4c" },
];
/** What he says from the corner, once for each part of the page. */
const calls = [
  ["#work", "Want to know more about a project?", "point"],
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
  const [game, setGame] = useState(0);
  const [loud, setLoud] = useState(true);
  const robot = useRef<RobotApi | null>(null);
  const talk = useRef(lines),
    local = useRef<ReturnType<typeof makeLocal> | null>(null),
    busy = useRef(0),
    turn = useRef(0),
    alive = useRef(true),
    wait = useRef(0);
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
  const send = useCallback(async (raw: string) => {
    const text = cut(raw.trim(), 800);
    if (!text || busy.current) return;
    const mine = (busy.current = ++turn.current);
    put({ who: "you", text });
    clearTimeout(wait.current);
    // Dance, jump, a game: he does that himself, without a server.
    const trick = findTrick(text);
    if (trick) {
      put({ who: "me", text: trick.say });
      busy.current = 0;
      setMood("");
      setTyping(false);
      if (trick.game) setGame((n) => n + 1);
      else robot.current?.play(trick.act, true);
      return;
    }
    setGame(0);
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
    if (felt) robot.current?.play(felt, true);
    setMood("talk");
    for (let i = 0; i < Math.min(14, words); i++) setTimeout(blip, i * 95);
    wait.current = window.setTimeout(() => setMood(""), 400 + words * 60);
  }, []);
  const again = () => {
    busy.current = 0;
    local.current = null;
    clearTimeout(wait.current);
    setMood("");
    setGame(0);
    robot.current?.play("spin", true);
    talk.current = [{ who: "me", ...opening }];
    setLines(talk.current);
    field.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    alive.current = true;
    setLoud(soundOn());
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
      off = window.setTimeout(() => setCall(""), 5200);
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
      el.scrollTo({ top: lines.length < 2 ? 0 : last.offsetTop - 76, behavior: calm() ? "auto" : "smooth" });
  }, [lines, mood, open]);
  // The game stands under the last line.
  useEffect(() => {
    const el = log.current;
    if (game && el) el.scrollTo({ top: el.scrollHeight, behavior: calm() ? "auto" : "smooth" });
  }, [game]);

  useEffect(() => {
    if (!open) return;
    const el = box.current!;
    (matchMedia("(pointer: fine)").matches ? field.current! : el).focus({ preventScroll: true });
    if (talk.current.length < 2) robot.current?.play("wave", true);
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.contains(document.activeElement)) shut();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [open]);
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
          <p>
            <b>Enter</b>
            <span>
              {live
                ? "AI agent. It can be wrong. An AI service reads this talk."
                : "Answers prepared by Ahsan"}
            </span>
          </p>
          {!fresh && (
            <button type="button" className="agent-new" onClick={again}>
              New talk
            </button>
          )}
          <button type="button" aria-label="Close" onClick={shut}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 4l12 12M16 4 4 16" />
            </svg>
          </button>
        </div>
        <div
          ref={log}
          className={`agent-log ${fresh ? "is-fresh" : ""}`}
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
                    <Show key={n} act={a} leave={leave} />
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
          {!!game && <Game key={game} robot={robot} />}
          {!fresh && !game && mood !== "think" && !!last.chips?.length && (
            <div className="agent-chips">
              {last.chips.map((c) => (
                <button key={c} type="button" onClick={() => pick(c)}>
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="agent-play" role="group" aria-label="Play with Enter">
          {games.map((g) => (
            <button
              key={g.name}
              type="button"
              onClick={() => {
                wake();
                if (g.act === "game") setGame((n) => n + 1);
                else {
                  setGame(0);
                  robot.current?.play(g.act as ActName, true);
                }
              }}
            >
              {g.name}
            </button>
          ))}
          <button
            type="button"
            className="agent-sound"
            aria-pressed={loud}
            onClick={() => {
              setSound(!loud);
              setLoud(!loud);
              if (!loud) wake();
            }}
          >
            Sound {loud ? "on" : "off"}
          </button>
        </div>
        <form
          className="agent-form"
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
      </div>
      <Robot
        ref={key}
        api={robot}
        mood={mood || (typing ? "listen" : "")}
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
