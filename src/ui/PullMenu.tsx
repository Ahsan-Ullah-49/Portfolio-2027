"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { calm, gsap } from "@/lib/motion";
import { Go } from "./Shell";

const rows = [
  { t: "Home", href: "/", id: "", pic: "home" },
  { t: "Work", href: "/#work", id: "work", pic: "work" },
  { t: "Services", href: "/#services", id: "services", pic: "services" },
  { t: "Tech stack", href: "/#stack", id: "stack", pic: "tools" },
  { t: "About", href: "/#about", id: "about", pic: "about" },
  { t: "Contact", href: "/contact/", id: "", pic: "contact" },
];

/** Which row the visitor is on: the page itself, or the section in the middle of the screen. */
const whereAmI = (path: string) => {
  if (path.startsWith("/contact")) return "Contact";
  if (path.startsWith("/work")) return "Work";
  if (path !== "/") return "";
  if (scrollY < innerHeight * 0.5) return "Home";
  return (
    rows.find((r) => {
      const b = r.id ? document.getElementById(r.id)?.getBoundingClientRect() : null;
      return b && b.top < innerHeight / 2 && b.bottom > innerHeight / 2;
    })?.t ?? ""
  );
};

/**
 * The menu is one sheet of cloth hanging above the screen, and its label looks out below the edge.
 * Pull the label down, or press it, and the whole sheet drops, goes a little too far and settles.
 */
export function PullMenu() {
  const root = useRef<HTMLDivElement>(null),
    tag = useRef<HTMLButtonElement>(null);
  const set = useRef<(open: boolean) => void>(() => {});
  const [open, setOpen] = useState(false);
  const [here, setHere] = useState("");
  const path = usePathname();

  useEffect(() => {
    const el = root.current!,
      button = tag.current!,
      sheet = el.querySelector<HTMLElement>(".sheet")!,
      scrim = el.querySelector<HTMLElement>(".pull-scrim")!,
      words = el.querySelectorAll(".row-word > span"),
      still = calm();
    // `y` is how far the sheet is out, `swing` the angle of the label, `idle` how much it sways by itself.
    const s = { y: 0, swing: 0, idle: 1 };
    let on = false,
      h = 1,
      before = 0,
      bend = 0;
    const draw = () => {
      const p = s.y / h;
      el.classList.toggle("is-out", s.y > 0.5);
      // Cloth trails behind: the faster it moves, the more its lower edge swings away.
      bend += (Math.max(-26, Math.min(26, (s.y - before) * 0.55)) - bend) * 0.35;
      before = s.y;
      sheet.style.transform = `translate3d(0, ${s.y - h}px, 0) rotateX(${still ? 0 : bend.toFixed(2)}deg)`;
      scrim.style.opacity = String(Math.max(0, Math.min(1, p)) * 0.66);
      const sway = still ? 0 : Math.sin(performance.now() / 480) * 2.6 * s.idle;
      button.style.transform = `rotate(${(s.swing + sway).toFixed(2)}deg)`;
    };
    const size = () => {
      h = sheet.offsetHeight;
      s.y = before = on ? h : 0;
      draw();
    };
    const go = (next: boolean) => {
      if (next) setHere(whereAmI(location.pathname));
      const was = on;
      on = next;
      setOpen(next);
      gsap.killTweensOf(s);
      if (still) {
        s.y = on ? h : 0;
        return draw();
      }
      if (on) {
        gsap.to(s, { y: h, duration: 1.15, ease: "elastic.out(1, 0.7)" });
        gsap.to(s, { swing: 0, idle: 0.35, duration: 1.7, ease: "elastic.out(1.2, 0.22)" });
        gsap.fromTo(
          words,
          { yPercent: 115, rotate: 5 },
          {
            yPercent: 0,
            rotate: 0,
            duration: 0.75,
            stagger: 0.055,
            delay: 0.1,
            ease: "back.out(1.5)",
            overwrite: true,
          },
        );
      } else if (was) {
        // The label is tugged to one side first, then the sheet is whipped away.
        gsap
          .timeline()
          .to(s, { swing: -11, y: h + 16, duration: 0.22, ease: "power2.out" })
          .to(s, { y: 0, duration: 0.46, ease: "back.in(1.25)" })
          .to(s, { swing: 0, idle: 1, duration: 1.9, ease: "elastic.out(1.3, 0.2)" }, ">-0.04");
      } else gsap.to(s, { y: 0, swing: 0, duration: 0.9, ease: "elastic.out(1, 0.5)" });
    };
    set.current = go;
    size();
    const sizes = new ResizeObserver(size);
    sizes.observe(sheet);
    if (!still) gsap.ticker.add(draw);

    let grab: { x: number; y: number; from: number } | null = null,
      dragged = false;
    const down = (e: PointerEvent) => {
      if (e.button) return;
      grab = { x: e.clientX, y: e.clientY, from: s.y };
      dragged = false;
      button.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!grab) return;
      const dx = e.clientX - grab.x,
        dy = e.clientY - grab.y;
      if (!dragged) {
        if (Math.hypot(dx, dy) < 6) return;
        dragged = true;
        if (!on) setHere(whereAmI(location.pathname));
        gsap.killTweensOf(s);
        gsap.set(words, { yPercent: 0, rotate: 0 });
      }
      const raw = grab.from + dy;
      // Past the end the cloth still gives a little.
      s.y = raw > h ? h + (raw - h) * 0.25 : Math.max(0, raw);
      s.swing = Math.max(-26, Math.min(26, -dx * 0.18));
      draw();
    };
    const up = () => {
      if (!grab) return;
      grab = null;
      if (dragged) go(on ? s.y > h * 0.85 : s.y > h * 0.16);
    };
    // A click follows a drag too, and that one is already answered.
    const click = () => {
      if (dragged) {
        dragged = false;
        return;
      }
      go(!on);
    };
    const outside = (e: PointerEvent) => {
      if (on && !(e.target as HTMLElement).closest(".sheet")) go(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && on) {
        go(false);
        button.focus();
      }
    };
    const left = (e: FocusEvent) => {
      if (on && e.relatedTarget && !el.contains(e.relatedTarget as Node)) go(false);
    };
    button.addEventListener("pointerdown", down);
    button.addEventListener("pointermove", move);
    button.addEventListener("pointerup", up);
    button.addEventListener("pointercancel", up);
    button.addEventListener("click", click);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    el.addEventListener("focusout", left);
    return () => {
      gsap.ticker.remove(draw);
      sizes.disconnect();
      gsap.killTweensOf(s);
      gsap.killTweensOf(words);
      button.removeEventListener("pointerdown", down);
      button.removeEventListener("pointermove", move);
      button.removeEventListener("pointerup", up);
      button.removeEventListener("pointercancel", up);
      button.removeEventListener("click", click);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
      el.removeEventListener("focusout", left);
    };
  }, []);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else set.current(false);
  }, [path]);

  return (
    <div ref={root} className="pull">
      <div className="pull-scrim" aria-hidden="true" />
      <div className="sheet">
        <button
          ref={tag}
          type="button"
          className="pull-tag"
          aria-expanded={open}
          aria-controls="menu"
          aria-label={open ? "Close the menu" : "Pull me: open the menu"}
        >
          <span aria-hidden="true">{open ? "Close" : "Pull me"}</span>
        </button>
        <nav id="menu" aria-label="Main">
          <ul>
            {rows.map((r) => (
              <li key={r.t} className={r.t === here ? "row is-here" : "row"}>
                <Go
                  href={r.href}
                  aria-label={r.t}
                  aria-current={
                    r.t === here ? (path === "/" && r.t !== "Home" ? "location" : "page") : undefined
                  }
                  onClick={() => set.current(false)}
                >
                  <img src={`/menu/${r.pic}.webp`} alt="" width={480} height={320} decoding="async" />
                  <span className="row-word">
                    <span>
                      {[...r.t].map((c, i) => (
                        <i key={i} data-c={c} style={{ "--i": i } as React.CSSProperties}>
                          {c}
                        </i>
                      ))}
                    </span>
                  </span>
                  <svg className="row-go" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M7.5 16.5 16 8M9 7.5h7.5V15" />
                  </svg>
                </Go>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
