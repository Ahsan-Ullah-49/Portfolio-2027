"use client";
import { useEffect, useRef, useState } from "react";
import { calm, gsap, scrollToY, ScrollTrigger } from "@/lib/motion";
import { icons } from "@/data/icons";
import { steps } from "@/data/steps";
import {
  BITS,
  BOOKED,
  css,
  cursors,
  holds,
  houseAt,
  layers,
  lines,
  panels,
  parts,
  PH,
  pieces,
  poseAt,
  PW,
  zoom,
  type Part,
} from "./flowScript";
import { Mark } from "./Mark";

/** Screens of scrolling for pulling the section in, for that and drawing the screen, and for each step. The height in styles/steps.css follows these. */
const N = steps.length,
  PULL = 0.6,
  FIRST = 1.6,
  LONG = 0.72,
  END = 6,
  LAST = 7.1; // the first visitor of the finished site
/** The page is written with the last picture of the script, so it is complete without any script. */
const k = (name: string) => ({ "data-k": name, style: css(poseAt(name, END)) });
const box = (p: Part) => {
  const at = k(p);
  return { ...at, style: { ...at.style, width: `${parts[p][2]}em`, height: `${parts[p][3]}em` } };
};

const piece = (p: keyof typeof pieces) => {
  const at = k(p);
  return { ...at, style: { ...at.style, width: `${pieces[p][0]}em`, height: `${pieces[p][1]}em` } };
};
const frame = (i: number) => `${((i % 7) / 6) * 100}% ${(Math.floor(i / 7) / 5) * 100}%`;

const Site = () => (
  <>
    <div {...box("logo")} className="p-logo">
      <span>Hill Street Homes</span>
    </div>
    <div {...box("nav")} className="p-nav">
      <span>Homes</span>
      <span>Areas</span>
      <span>Contact</span>
    </div>
    <div {...box("title")} className="p-title">
      <span>
        Find a home
        <br />
        you love.
      </span>
    </div>
    <div {...box("text")} className="p-text">
      <span>Look around every house in 3D. Then book a visit.</span>
    </div>
    <div {...box("photo")} className="p-photo" />
    <div {...box("house")} className="p-house">
      <i style={{ backgroundPosition: frame(17) }} />
    </div>
    <div {...box("order")} className="p-btn">
      <span>Book a visit</span>
    </div>
    <div {...box("menu")} className="p-btn p-btn-2">
      <span>See homes</span>
    </div>
    <div {...box("tag")} className="p-tag">
      <b>4 bedrooms</b>
      <span>Pool and garden</span>
    </div>
  </>
);

/** Six steps from the first message to the live site. Ten cursors build the screen, and then a real page on it, while the visitor scrolls. */
export function Flow() {
  const root = useRef<HTMLElement>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const el = root.current!;
    if (calm()) return;
    setLive(true);
    el.classList.add("is-live");
    const items = [...el.querySelectorAll<HTMLElement>(".flow-list > li")],
      bars = [...el.querySelectorAll<HTMLElement>(".flow-bar i")],
      grounds = [...el.querySelectorAll<HTMLElement>(".flow-ground i")],
      house = el.querySelector<HTMLElement>(".p-house i")!;
    const actors = [...el.querySelectorAll<HTMLElement>("[data-k]")].map((node, i) => ({
      node,
      name: node.dataset.k!,
      hand: node.dataset.k!.startsWith("cur-"),
      i,
      was: "",
      holds: holds.filter((h) => h.name === node.dataset.k),
      held: "",
    }));
    const lamps = [...el.querySelectorAll<HTMLElement>("[data-t]")].map((node) => ({
      node,
      t: Number(node.dataset.t),
    }));
    const wash = el.querySelector<HTMLElement>(".page-wash")!,
      pub = el.querySelector<HTMLElement>(".app-go")!,
      note = el.querySelector<HTMLElement>(".note-pin")!,
      sheet = el.querySelector<HTMLElement>(".flow-stage")!,
      puller = el.querySelector<HTMLElement>(".flow-pull")!,
      win = el.querySelector<HTMLElement>(".flow-win")!;
    const strokes = [...el.querySelectorAll<SVGElement>("[data-line]")].map((node) => ({
      node,
      name: node.dataset.line!,
    }));
    let near = false,
      pull = -1,
      drawn = -1,
      now = -1.5,
      on = -1,
      time = 0,
      tall = false,
      shown = 17;
    const size = () => {
      tall = innerWidth < 760 || innerWidth <= innerHeight;
    };
    const tick = (_: number, ms: number) => {
      if (!near) return;
      const r = el.getBoundingClientRect(),
        gone = -r.top / innerHeight,
        want =
          gone < PULL
            ? -1.5
            : gone < FIRST
              ? -1.5 + ((gone - PULL) / (FIRST - PULL)) * 1.5
              : Math.min(LAST, (gone - FIRST) / LONG);
      // The hands trail the scroll a little, so a hard turn of the wheel still looks like work.
      now += (want - now) * (1 - Math.exp(-Math.min(ms, 50) / 110));
      if (Math.abs(want - now) < 0.0004) now = want;
      time += Math.min(ms, 50) / 1000;
      // One cursor comes in from the right, takes the edge of the sheet, and pulls the whole section over the empty room.
      const aim = Math.min(1, Math.max(0, gone / PULL));
      pull += (aim - pull) * (1 - Math.exp(-Math.min(ms, 50) / 90));
      if (Math.abs(aim - pull) < 0.0004) pull = aim;
      const go = pull * pull * (3 - 2 * pull),
        left = 97 * (1 - go),
        come = Math.min(1, Math.max(0, (gone + 0.45) / 0.4)),
        bulge = Math.sin(Math.min(1, pull * 1.04) * Math.PI);
      if (pull !== drawn || (gone < 0 && gone > -1)) {
        drawn = pull;
        sheet.style.transform = go < 1 ? `translate3d(${left.toFixed(3)}vw, 0, 0)` : "";
        sheet.style.borderRadius =
          go < 1 ? `${(2 + bulge * 17).toFixed(2)}vw 0 0 ${(2 + bulge * 17).toFixed(2)}vw / 50% 0 0 50%` : "";
        puller.style.transform = `translate3d(${(left + (1 - come) * 14 - Math.max(0, pull - 0.9) * 90).toFixed(3)}vw, ${((1 - come) * 24 + Math.sin(pull * 5) * 3).toFixed(2)}vh, 0) scale(${pull > 0.01 && pull < 0.99 ? 0.88 : 1})`;
        puller.style.visibility = come > 0 && pull < 0.999 ? "visible" : "hidden";
      }
      win.classList.toggle("is-on", now >= BOOKED);
      for (const l of strokes) {
        const p = poseAt(l.name, now);
        l.node.style.strokeDashoffset = (1 - p.c).toFixed(4);
        l.node.style.opacity = p.c > 0 ? p.o.toFixed(3) : "0";
      }
      for (const a of actors) {
        const p = poseAt(a.name, now);
        if (a.hand && pull < 0.97) p.o = 0;
        if (a.hand && p.o > 0) {
          p.x += Math.sin(time * 1.3 + a.i * 2.1) * 0.12;
          p.y += Math.cos(time * 1.1 + a.i * 1.7) * 0.12;
        }
        if (a.name === "rig" && tall) {
          p.s *= zoom(now, innerWidth < 600 ? 0.42 : 0.06);
          p.ry *= 0.5;
        }
        const s = css(p),
          mark = s.transform + s.opacity + s.clipPath;
        const h = a.holds.find((x) => now >= x.from && now <= x.to)?.c ?? "";
        if (h !== a.held) {
          a.held = h;
          a.node.classList.toggle("is-held", !!h);
          if (h) a.node.style.setProperty("--hold", h);
        }
        if (mark === a.was) continue;
        a.was = mark;
        a.node.style.transform = s.transform;
        a.node.style.opacity = String(s.opacity);
        a.node.style.visibility = s.visibility;
        a.node.style.clipPath = s.clipPath;
      }
      wash.style.clipPath = `inset(0 ${((1 - poseAt("wash", now).o) * 100).toFixed(2)}% 0 0)`;
      const f = houseAt(now);
      if (f !== shown) {
        shown = f;
        house.style.backgroundPosition = frame(f);
      }
      // The colour of the room changes so slowly that it is felt more than seen.
      grounds.forEach((g, n) => {
        const t = n ? Math.min(1, Math.max(0, (now - n + 0.45) / 0.9)) : 1;
        g.style.opacity = (t * t * (3 - 2 * t)).toFixed(3);
        g.style.visibility = t > 0 && (n === N - 1 || now - n < 1.6) ? "visible" : "hidden";
      });
      lamps.forEach((l) => l.node.classList.toggle("is-lit", now >= l.t));
      pub.classList.toggle("is-live", now >= 5.14);
      note.classList.toggle("is-done", now >= 4.62);
      const i = Math.min(N - 1, Math.max(0, Math.floor(now + 0.001)));
      items.forEach((li, n) => li.style.setProperty("--f", Math.min(1, Math.max(0, now - n)).toFixed(3)));
      bars.forEach((b, n) => b.style.setProperty("--f", Math.min(1, Math.max(0, now - n)).toFixed(3)));
      if (i === on) return;
      on = i;
      items.forEach((li, n) => {
        li.classList.toggle("is-on", n === i);
        li.classList.toggle("is-done", n < i);
      });
    };
    size();
    window.addEventListener("resize", size);
    const seen = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
      },
      { rootMargin: "20% 0px" },
    );
    seen.observe(el);
    gsap.ticker.add(tick);
    ScrollTrigger.refresh();
    return () => {
      window.removeEventListener("resize", size);
      seen.disconnect();
      gsap.ticker.remove(tick);
      el.classList.remove("is-live");
    };
  }, []);

  const jump = (i: number) =>
    scrollToY(root.current!.offsetTop + (FIRST + (i + 0.5) * LONG) * innerHeight, 1.1);
  return (
    <section ref={root} id="steps" className="flow" style={{ "--steps": N } as React.CSSProperties}>
      <div className="flow-hold">
        <div className="flow-stage">
          <div className="flow-ground" aria-hidden="true">
            {steps.map((s) => (
              <i key={s.t} style={{ "--c": s.c } as React.CSSProperties} />
            ))}
          </div>
          <h2>
            From first message to <em>live site</em>
          </h2>
          <div className="flow-scene" aria-hidden="true">
            <div className="rig-fine">
              <div {...k("rig")} className="rig">
                <div {...piece("foot")} className="mon-foot" />
                <div {...piece("neck")} className="mon-neck" />
                <div {...piece("back")} className="mon-back" />
                <div {...piece("mon")} className="mon" />
                <div {...piece("glass")} className="mon-glass" />
                <div {...piece("top")} className="app-top">
                  <div {...k("file")} className="app-file">
                    <Mark />
                    Hill Street Homes
                  </div>
                  <div {...k("url")} className="app-url">
                    yourbusiness.com
                  </div>
                  <ul className="app-who">
                    {Object.values(cursors)
                      .slice(0, 6)
                      .map(([name, c]) => (
                        <li key={name} style={{ background: c }}>
                          {name[0]}
                        </li>
                      ))}
                  </ul>
                  <div className="app-go">
                    <span>Publish</span>
                    <b>Live</b>
                  </div>
                </div>
                <div {...piece("left")} className="app-side app-left">
                  <h4>On the page</h4>
                  <ul>
                    {layers.map(([t, at]) => (
                      <li key={t} data-t={at} className="is-lit">
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
                <div {...piece("right")} className="app-side app-right">
                  {panels.map((p, i) => (
                    <div key={p.t} {...k(`panel-${i}`)} className="app-panel">
                      <h4>{p.t}</h4>
                      <dl>
                        {p.rows.map(([a, b, at]) => (
                          <div key={a} data-t={at} className="is-lit">
                            <dt>{a}</dt>
                            <dd>{b}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}
                </div>
                <div {...k("tray")} className="tray">
                  <span>Your files</span>
                </div>
                <div {...k("page")} className="page">
                  <div {...k("sheet")} className="page-sheet">
                    <div className="page-ground" style={{ width: `${PW}em`, height: `${PH}em` }} />
                  </div>
                  <div {...k("wash")} className="page-hold">
                    <div className="page-wash" style={{ width: `${PW}em`, height: `${PH}em` }} />
                  </div>
                  {(Object.keys(parts) as Part[])
                    .filter((p) => p !== "house")
                    .map((p) => {
                      const at = k(`plan-${p}`);
                      return (
                        <i
                          key={p}
                          {...at}
                          className="plan"
                          style={{ ...at.style, width: `${parts[p][2]}em`, height: `${parts[p][3]}em` }}
                        />
                      );
                    })}
                  <Site />
                  <div {...k("note")} className="note-pin">
                    <span>Can this button be bigger?</span>
                    <b>Done</b>
                  </div>
                </div>
                <div {...k("miss")} className="miss">
                  Still missing: the room list
                </div>
                <div {...k("say-1")} className="say">
                  <span>Hi, I need a website for my real estate company.</span>
                </div>
                <div {...k("say-2")} className="say say-me">
                  <span>Sure. What should people do on it?</span>
                </div>
                <div {...k("say-3")} className="say">
                  <span>Look around the homes in 3D and book a visit.</span>
                </div>
                <div {...k("phone")} className="phone">
                  <div>
                    <b>Hill Street Homes</b>
                    <i style={{ backgroundPosition: frame(17) }} />
                    <strong>Find a home you love.</strong>
                    <u>Book a visit</u>
                  </div>
                </div>
                <svg className="lines" viewBox="-3 -3 68 50">
                  {lines.map((l) => (
                    <polyline
                      key={l.name}
                      data-line={l.name}
                      pathLength={1}
                      points={l.dots.map((d) => d.join()).join(" ")}
                      stroke={l.c}
                    />
                  ))}
                </svg>
                {Array.from({ length: BITS }, (_, i) => (
                  <i key={i} {...k(`bit-${i}`)} className="bit" />
                ))}
                {Object.entries(cursors).map(([id, [name, c]]) => (
                  <div key={id} {...k(`cur-${id}`)} className="hand">
                    <svg viewBox="0 0 24 24">
                      <path
                        d="M2 2 21 9.500 12.800 12.800 9.500 21z"
                        fill={c}
                        stroke="#0d1019"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span style={{ background: c }}>{name}</span>
                  </div>
                ))}
                <div {...k("guest")} className="hand">
                  <svg viewBox="0 0 24 24">
                    <path
                      d="M2 2 21 9.500 12.800 12.800 9.500 21z"
                      fill="#35c46a"
                      stroke="#0d1019"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span style={{ background: "#35c46a" }}>A new customer</span>
                </div>
              </div>
            </div>
          </div>
          <div className="flow-win" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d={icons.whatsapp} />
            </svg>
            <div>
              <b>New visit booked</b>
              <span>Saturday, 4 pm. The site did this by itself.</span>
            </div>
          </div>
          <div className="flow-bar" aria-hidden="true">
            {steps.map((s) => (
              <i key={s.t} />
            ))}
          </div>
          <ol className="flow-list">
            {steps.map((s, i) => (
              <li key={s.t}>
                <h3>
                  {live ? (
                    <button type="button" onClick={() => jump(i)}>
                      {s.t}
                    </button>
                  ) : (
                    s.t
                  )}
                </h3>
                <div className="flow-more">
                  <div>
                    <p>{s.d}</p>
                    <dl>
                      <div>
                        <dt>You</dt>
                        <dd>{s.you}</dd>
                      </div>
                      <div>
                        <dt>Me</dt>
                        <dd>{s.me}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="flow-pull" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path
              d="M2 2 21 9.500 12.800 12.800 9.500 21z"
              fill="#ff6b2c"
              stroke="#0d1019"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
          <span>Ahsan</span>
        </div>
      </div>
    </section>
  );
}
