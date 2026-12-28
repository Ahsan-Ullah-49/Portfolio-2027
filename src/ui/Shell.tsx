"use client";
import Lenis from "lenis";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ComponentProps, type PointerEvent, type ReactNode } from "react";
import { site } from "@/data/site";
import { calm, gsap, scroller, scrollToId, ScrollTrigger, SplitText } from "@/lib/motion";
import { Agent } from "./Agent";
import { Cursor } from "./Cursor";
import { Mark } from "./Mark";
import { Veil, type VeilWays } from "./Veil";
import { PullMenu } from "./PullMenu";

/** The page transition. `cover` closes it, and it opens again when the next page is there. */
const door: { ways: { current: VeilWays | null } } = { ways: { current: null } };

/** Goes to another place of the site: a page behind the sheets of colour, or a part of this page. */
export function useGo() {
  const router = useRouter(),
    path = usePathname();
  return async (href: string) => {
    const [to, hash] = href.split("#");
    if ((to || "/") === path) {
      if (hash) scrollToId(hash);
      else if (scroller.lenis) scroller.lenis.scrollTo(0);
      else window.scrollTo(0, 0);
      return;
    }
    await door.ways.current?.cover(href);
    router.push(href);
  };
}

export function Go({ href, children, onClick, ...rest }: ComponentProps<typeof Link> & { href: string }) {
  const go = useGo();
  return (
    <Link
      href={href}
      {...rest}
      onClick={async (e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        await go(href);
      }}
    >
      {children}
    </Link>
  );
}

/** The pointer tells the button where it came in, so the second colour grows from there, and the key tilts towards it. */
const feel = (e: PointerEvent<HTMLAnchorElement>) => {
  if (e.pointerType !== "mouse") return;
  const b = e.currentTarget,
    r = b.getBoundingClientRect(),
    x = (e.clientX - r.left) / r.width,
    y = (e.clientY - r.top) / r.height;
  if (e.type === "pointerenter" || e.type === "pointerleave") {
    b.style.setProperty("--x", `${x * 100}%`);
    b.style.setProperty("--y", `${y * 100}%`);
  }
  const out = e.type === "pointerleave";
  b.style.setProperty("--ry", out ? "0deg" : `${(x - 0.5) * 22}deg`);
  b.style.setProperty("--rx", out ? "0deg" : `${(0.5 - y) * 20}deg`);
};

export function Button({
  href,
  children,
  tone = "solid",
  about,
}: {
  href: string;
  children: ReactNode;
  about?: string;
  tone?: "solid" | "line" | "ink";
}) {
  const cls = `btn btn-${tone}`,
    face = (
      <span>
        <i data-text={typeof children === "string" ? children : undefined}>{children}</i>
      </span>
    );
  const more = about && <b className="sr">: {about}</b>,
    on = { onPointerEnter: feel, onPointerMove: feel, onPointerLeave: feel };
  if (href.startsWith("/") && !href.endsWith(".pdf"))
    return (
      <Go href={href} className={cls} {...on}>
        {face}
        {more}
      </Go>
    );
  return (
    <a
      href={href}
      className={cls}
      target={href.startsWith("http") ? "_blank" : undefined}
      rel="noreferrer"
      download={href.endsWith(".pdf") || undefined}
      {...on}
    >
      {face}
      {more}
    </a>
  );
}

/** His sign and his title, at the top of a page. */
export const Badge = () => (
  <Go href="/" className="badge" aria-label={`${site.name}, home`}>
    <Mark />
    <span>
      Full Stack Developer
      <br />
      &amp; AI Engineer
    </span>
  </Go>
);

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const main = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (calm()) return;
    const lenis = new Lenis({ lerp: 0.12 });
    scroller.lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      scroller.lenis = null;
    };
  }, []);

  // The label of the menu goes up while the page moves down, and hangs down again as soon as the page rests.
  useEffect(() => {
    const html = document.documentElement;
    let last = scrollY,
      rest = 0;
    html.classList.remove("nav-away");
    const onScroll = () => {
      const y = scrollY;
      html.classList.toggle("at-top", y < innerHeight * 0.4);
      clearTimeout(rest);
      rest = window.setTimeout(() => html.classList.remove("nav-away"), 260);
      if (Math.abs(y - last) < 6) return;
      html.classList.toggle("nav-away", y > last && y > 160);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(rest);
      window.removeEventListener("scroll", onScroll);
    };
  }, [path]);

  useEffect(() => {
    const hash = location.hash.slice(1);
    if (!first.current) {
      if (scroller.lenis) scroller.lenis.scrollTo(0, { immediate: true, force: true });
      else window.scrollTo(0, 0);
    }
    first.current = false;
    let gone = false;
    let ctx: gsap.Context | null = null;
    const splits: SplitText[] = [];
    document.fonts.ready.then(() => {
      if (gone) return;
      if (!calm()) {
        ctx = gsap.context(() => {
          for (const el of main.current!.querySelectorAll<HTMLElement>("[data-rise]"))
            splits.push(
              SplitText.create(el, {
                type: "lines",
                mask: "lines",
                linesClass: "ln",
                aria: "none",
                autoSplit: true,
                onSplit: (s) =>
                  gsap.from(s.lines, {
                    yPercent: 110,
                    duration: 0.95,
                    stagger: 0.07,
                    ease: "settle",
                    scrollTrigger: { trigger: el, start: "top 88%", once: true },
                  }),
              }),
            );
          for (const el of main.current!.querySelectorAll<HTMLElement>("[data-open]"))
            gsap.fromTo(
              el,
              { clipPath: "inset(0% 0% 100% 0%)" },
              {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 1.1,
                ease: "travel",
                scrollTrigger: { trigger: el, start: "top 86%", once: true },
              },
            );
        }, main.current!);
      }
      ScrollTrigger.refresh();
      // The smooth scroll still knows the height of the page before, so it measures again first.
      scroller.lenis?.resize();
      if (hash) scrollToId(hash, true);
      door.ways.current?.lift();
    });
    return () => {
      gone = true;
      splits.forEach((s) => s.revert());
      ctx?.revert();
    };
  }, [path]);

  return (
    <>
      <a className="skip" href="#main">
        Skip to the content
      </a>
      <header>
        <Badge />
        <PullMenu />
      </header>
      <div id="main" ref={main}>
        {children}
      </div>
      <Veil ways={door.ways} />
      <Agent />
      <Cursor />
    </>
  );
}
