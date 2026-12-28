"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { site, whatsappLink } from "@/data/site";
import { calm, scroller } from "@/lib/motion";
import type { FootInput, FootStage } from "@/three/footScene";
import { mount } from "@/three/kit";
import { point } from "./Cursor";
import { Icon } from "./Icon";
import { leaf, Mark } from "./Mark";
import type { IconName } from "@/data/icons";
import { hasGraphics } from "./painter";
import { Go, useGo } from "./Shell";

const explore = [
  ["Work", "/#work"],
  ["Services", "/#services"],
  ["Tech stack", "/#stack"],
  ["About", "/#about"],
  ["Contact me", "/contact/"],
];
const can = [
  ["Web development", "/web-development/"],
  ["AI automation", "/ai-automation/"],
  ["Video editing", "/video-editing/"],
  ["UI/UX designing", "/ui-ux-design/"],
  ["Digital marketing", "/digital-marketing/"],
];
/** A list of links with a heading. Under the pointer the leaf of the logo grows in front of a link. */
const Links = ({ title, list }: { title: string; list: string[][] }) => (
  <div>
    <h3>{title}</h3>
    <ul>
      {list.map(([name, href]) => (
        <li key={href}>
          <Go href={href}>
            <svg viewBox="28 46 40 22" aria-hidden="true">
              <path d={leaf} />
            </svg>
            <span>{name}</span>
          </Go>
        </li>
      ))}
    </ul>
  </div>
);
/** A button with its sign on a coloured plate. The plate grows over the whole button under the pointer. */
const Key = ({
  icon,
  href,
  children,
  save,
}: {
  icon: IconName;
  href: string;
  children: string;
  save?: boolean;
}) => (
  <a
    className={`foot-key is-${icon}`}
    href={href}
    download={save}
    {...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" })}
  >
    <Icon name={icon} />
    <span>{children}</span>
  </a>
);

/** How far the visitor has to scroll on after the end, in pixels of the wheel, before the contact page opens. */
const FAR = 420;

/** The last page. It lies still under the site, and the site goes up like a sheet and shows it: one pane of liquid glass over flowing strips of colour, with his name in glass letters that fall and can be knocked over. */
export function Footer() {
  const root = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    scene = useRef<FootStage | null>(null);
  const [clock, setClock] = useState(""),
    [down, setDown] = useState(false),
    path = usePathname(),
    go = useGo(),
    way = useRef(go),
    last = path !== "/contact/";
  useEffect(() => {
    way.current = go;
  });

  useEffect(() => {
    const show = () =>
      setClock(
        new Intl.DateTimeFormat("en", {
          hour: "numeric",
          minute: "2-digit",
          timeZone: "Asia/Karachi",
        }).format(new Date()),
      );
    show();
    const t = setInterval(show, 20_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const el = canvas.current!,
      foot = root.current!,
      main = foot.parentElement!,
      sheet = foot.previousElementSibling as HTMLElement,
      html = document.documentElement;
    const input: FootInput = {
        x: -999,
        y: -999,
        on: false,
        end: 0,
        floor: 0,
        glass: [0, 0, 1, 1, 0],
        text: 0,
      },
      pane = foot.querySelector<HTMLElement>(".foot-glass")!;
    let stop = () => {},
      open = 0,
      fell = false,
      px = 0,
      py = 0;
    // The canvas lies behind the page all the time, so it only draws while a part of it is free.
    el.dataset.rest = "1";
    // A last page that is higher than the screen cannot lie still: it scrolls like any other part.
    const fit = () => {
      const top = foot.querySelector<HTMLElement>(".foot-top")!;
      input.floor = foot.querySelector<HTMLElement>(".foot-end")!.offsetHeight;
      input.glass = [
        pane.offsetLeft,
        pane.offsetTop,
        pane.offsetWidth,
        pane.offsetHeight,
        parseFloat(getComputedStyle(pane).borderTopLeftRadius),
      ];
      input.text = pane.offsetTop + top.offsetTop + top.offsetHeight;
      main.classList.toggle("is-under", foot.offsetHeight <= innerHeight + 2);
    };
    const look = () => {
      const free = innerHeight - sheet.getBoundingClientRect().bottom;
      open = Math.min(1, Math.max(0, free / Math.min(innerHeight, foot.offsetHeight)));
      foot.style.setProperty("--open", open.toFixed(3));
      html.classList.toggle("foot-here", open > 0.93);
      // The letters fall every time the last page comes into view.
      if (scene.current && open > 0.55 && !fell) {
        fell = true;
        scene.current.drop();
      } else if (open < 0.02 && fell) {
        fell = false;
        scene.current?.reset();
      }
      if (free > 0) delete el.dataset.rest;
      else el.dataset.rest = "1";
    };
    fit();
    look();
    const size = new ResizeObserver(() => {
      fit();
      look();
    });
    size.observe(foot);
    window.addEventListener("scroll", look, { passive: true });
    window.addEventListener("resize", look);
    if (hasGraphics() && !calm()) {
      stop = mount(
        el,
        async () => (scene.current = await (await import("@/three/footScene")).footScene(el, input, setDown)),
        () => {
          foot.classList.add("is-live");
          look();
        },
        "120% 0px",
        () =>
          new Promise((ok) => {
            const near = () => {
              if (sheet.getBoundingClientRect().bottom < innerHeight * 2.2) {
                window.removeEventListener("scroll", near);
                ok(null);
              }
            };
            window.addEventListener("scroll", near, { passive: true });
            near();
          }),
      );
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const b = el.getBoundingClientRect();
      input.x = e.clientX - b.left;
      input.y = e.clientY - b.top;
      input.on = open > 0.6;
      if (input.on) scene.current?.push(input.x, input.y, input.x - px, input.y - py);
      px = input.x;
      py = input.y;
      const hot = scene.current?.over(px, py);
      point(el, hot ? "pointer" : "", hot ? "Knock it over" : "");
    };
    const tap = (e: MouseEvent) => {
      const b = el.getBoundingClientRect();
      scene.current?.hop(e.clientX - b.left, e.clientY - b.top);
    };
    foot.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("click", tap);

    // Whoever comes here with the Tab key gets the page lifted, so nothing is chosen while it is covered.
    const lift = (e: FocusEvent) => {
      if (open < 0.98 && (e.target as Element).matches(":focus-visible")) {
        const y = html.scrollHeight - innerHeight;
        if (scroller.lenis) scroller.lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo(0, y);
      }
    };
    foot.addEventListener("focusin", lift);

    // Scrolling on after the end pulls the contact page in. It goes back by itself when the visitor stops.
    let pull = 0,
      met = 0,
      gone = false,
      finger = 0,
      wait = 0;
    const show = () => {
      input.end = pull / FAR;
      foot.style.setProperty("--pull", input.end.toFixed(3));
      foot.classList.toggle("is-pulled", pull > 0);
    };
    const ease = () => {
      pull = Math.max(0, pull - 14);
      show();
      if (pull) wait = window.setTimeout(ease, 16);
    };
    const more = (by: number) => {
      if (gone || !last) return;
      const end = scrollY + innerHeight >= html.scrollHeight - 3;
      if (!end || by < 0) {
        met = 0;
        if (pull) ease();
        return;
      }
      // The rest of the scroll that brought the visitor here does not count.
      const now = performance.now();
      if (!met) {
        met = now;
        return;
      }
      if (now - met < 450) return;
      clearTimeout(wait);
      pull = Math.min(FAR, pull + Math.min(by, 120));
      show();
      if (pull < FAR) {
        wait = window.setTimeout(ease, 700);
        return;
      }
      gone = true;
      void way.current("/contact/");
    };
    const wheel = (e: WheelEvent) => {
      if (!(e.target as Element).closest?.("[data-lenis-prevent]"))
        more(e.deltaMode ? e.deltaY * 32 : e.deltaY);
    };
    const touch = (e: TouchEvent) => {
        finger = e.touches[0].clientY;
      },
      drag = (e: TouchEvent) => {
        const y = e.touches[0].clientY;
        if (!(e.target as Element).closest?.("[data-lenis-prevent]")) more((finger - y) * 1.5);
        finger = y;
      };
    if (!calm()) {
      window.addEventListener("wheel", wheel, { passive: true });
      window.addEventListener("touchstart", touch, { passive: true });
      window.addEventListener("touchmove", drag, { passive: true });
    }
    return () => {
      stop();
      scene.current = null;
      size.disconnect();
      clearTimeout(wait);
      html.classList.remove("foot-here");
      foot.classList.remove("is-live", "is-pulled");
      window.removeEventListener("scroll", look);
      window.removeEventListener("resize", look);
      foot.removeEventListener("pointermove", move);
      foot.removeEventListener("focusin", lift);
      el.removeEventListener("click", tap);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", touch);
      window.removeEventListener("touchmove", drag);
    };
  }, [last]);

  const up = () => {
    if (scroller.lenis) scroller.lenis.scrollTo(0, { duration: 1.8 });
    else window.scrollTo(0, 0);
  };
  return (
    <footer ref={root} className="foot">
      <canvas ref={canvas} aria-hidden="true" />
      <div className="foot-glass">
        <div className="foot-top">
          <div className="foot-hello">
            <Go href="/" className="foot-logo" aria-label={`${site.name}, back to the first screen`}>
              <Mark />
            </Go>
            <h2>Say Hello</h2>
            <div className="foot-keys">
              <Key icon="whatsapp" href={whatsappLink()}>
                {site.whatsapp.label}
              </Key>
              <Key icon="mail" href={`mailto:${site.email}`}>
                {site.email}
              </Key>
            </div>
            <p>
              {site.city}, {site.country}
              {clock && <>. It is {clock} here.</>}
            </p>
          </div>
          <nav aria-label="All pages">
            <Links title="Explore" list={explore} />
            <Links title="Services" list={can} />
          </nav>
          <div className="foot-more-ways">
            <div className="foot-keys">
              <Key icon="github" href={site.github}>
                GitHub
              </Key>
              <Key icon="file" href={site.cv} save>
                Download CV
              </Key>
            </div>
            <ul className="foot-social">
              {site.social.map((s) => (
                <li key={s.icon} className={`is-${s.icon}`}>
                  {s.href ? (
                    <a href={s.href} target="_blank" rel="noreferrer" aria-label={s.name}>
                      <Icon name={s.icon} />
                    </a>
                  ) : (
                    <span aria-hidden="true">
                      <Icon name={s.icon} />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="foot-name" aria-hidden="true">
          <span>AHSAN</span> <span>ULLAH</span>
        </p>
      </div>
      <div className="foot-end">
        <p>© 2026 {site.fullName}</p>
        {last && (
          <p className="foot-more" aria-hidden="true">
            <b data-text="Keep scrolling to write to me">Keep scrolling to write to me</b>
          </p>
        )}
        <span className="foot-acts">
          <button
            type="button"
            className={`foot-fix ${down ? "is-on" : ""}`}
            tabIndex={down ? 0 : -1}
            aria-hidden={!down}
            onClick={() => {
              scene.current?.reset();
              scene.current?.drop();
            }}
          >
            Put my name back
          </button>
          <button type="button" className="foot-up" onClick={up} aria-label="Back to the top">
            <Icon name="up" />
            <Icon name="up" />
          </button>
        </span>
      </div>
    </footer>
  );
}
