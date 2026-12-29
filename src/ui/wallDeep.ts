import { gsap, scrollToY, ScrollTrigger } from "@/lib/motion";
import { magnet, makeSpring } from "@/lib/magnet";
import { shotSrc, work } from "@/data/work";
import { mount } from "@/three/kit";
import type { RingInput, RingStage } from "@/three/ringScene";
import { fillChain, LINKS } from "./Chain";
import { point as aim } from "./Cursor";
import { TURN } from "./wallFlat";

const LOOK = 0.6; // screens of scrolling in which the ring stands and the line under it fills
export const IN = LOOK + 1; // and then the way to its inside
const ALONE = 2.4; // seconds in which the line fills by itself when nobody scrolls

/** The first screen opens without company: the ring is built after it, or at once when the visitor scrolls. */
const quiet = () =>
  new Promise<void>((go) => {
    if (scrollY > 40) return go();
    const done = () => {
        clearTimeout(t);
        removeEventListener("scroll", done);
        go();
      },
      t = setTimeout(done, 3800);
    addEventListener("scroll", done, { passive: true });
  });

/** The ring in real 3D: turn it by hand from outside, scroll to fly in, scroll on to go from screen to screen. */
export function wallDeep(el: HTMLElement) {
  const box = el.querySelector<HTMLElement>(".wall-stage")!;
  /** The height of one screen. On a phone it stays the same while the address bar comes and goes. */
  const screen = () => box.offsetHeight;
  const canvas = el.querySelector<HTMLCanvasElement>(".deep")!,
    texts = [...el.querySelectorAll<HTMLElement>(".wall-text")],
    tabs = [...el.querySelectorAll<HTMLElement>(".wall-tabs button")],
    head = el.querySelector<HTMLElement>(".ring-head")!;
  const input: RingInput = { enter: 0, at: 0, spin: Math.PI + 0.5, nx: 0, ny: 0, rise: 0, over: -1 };
  let stage: RingStage | null = null,
    on = -2,
    near = false,
    fresh = true,
    fill = 0;
  const spring = makeSpring(70, 15);
  el.classList.add("is-live", "is-deep");
  el.style.setProperty("--in", String(IN));
  const stop = mount(
    canvas,
    async () =>
      (stage = await (
        await import("@/three/ringScene")
      ).ringScene(
        canvas,
        input,
        [0, 1].flatMap((n) => work.map((p) => shotSrc(p.shots[n]))),
      )),
    () => el.classList.add("is-on"),
    "60% 0px",
    quiet,
  );

  const glow = () => {
    const n = on >= 0 ? on : input.over >= 0 ? input.over % work.length : -1;
    el.style.setProperty("--glow", n < 0 ? "" : work[n].light);
  };
  let grab: { x: number; y: number; spin: number; far: number } | null = null,
    push = 0;
  // What is under the pointer. The ring also moves while the pointer rests, so this is asked again now and then.
  let rest: [number, number] | null = null,
    frames = 0;
  const hover = () => {
    if (!rest) return;
    const hit = stage ? stage.pick(...rest) : -1,
      i = hit % work.length,
      outside = input.enter < 0.5;
    aim(
      canvas,
      hit >= 0 ? "pointer" : outside ? "grab" : "",
      hit >= 0 ? (i === on ? "Open" : work[i].name) : outside ? "Drag" : "",
    );
    if (hit !== input.over) {
      input.over = hit;
      glow();
    }
  };
  const tick = (_ = 0, ms = 16) => {
    if (!near) return;
    if (rest && !grab && ++frames % 10 === 0) hover();
    const gone = -el.getBoundingClientRect().top / screen(),
      x = Math.min(work.length - 1, Math.max(0, (gone - IN) / TURN));
    input.rise = Math.min(1, Math.max(0, gone + 1));
    input.enter = Math.min(1, Math.max(0, (gone - LOOK) / (IN - LOOK - 0.1)));
    // The line starts by itself as soon as it can be seen, and scrolling makes it faster. It never jumps, so a hard turn of the wheel shows it too.
    const s = Math.min(ms, 60) / 1000;
    if (gone < -0.9) fill = 0;
    else if (gone > -0.15 && input.enter < 0.3)
      fill = Math.min(
        LINKS,
        Math.max(fill + (s * LINKS) / ALONE, Math.min((gone / LOOK) * LINKS, fill + s * 9)),
      );
    fillChain(head, fill);
    const goal = magnet(x, 0.22);
    input.at = fresh ? goal : spring(input.at, goal, ms, Math.max(3.4, Math.abs(goal - input.at) * 3));
    fresh = false;
    head.style.opacity = String(1 - Math.min(1, input.enter * 4));
    head.style.transform = `translateY(${-input.enter * 26}vh)`;
    head.style.visibility = input.enter > 0.26 ? "hidden" : "";
    tabs[0].parentElement!.classList.toggle("is-on", input.enter > 0.9);
    tabs.forEach((b, n) =>
      b.style.setProperty("--done", Math.min(1, Math.max(0, (gone - IN) / TURN - n + 0.5)).toFixed(3)),
    );
    const i = input.enter > 0.9 ? Math.round(input.at) : -1;
    if (i !== on) {
      on = i;
      glow();
      texts.forEach((t, n) => {
        t.classList.toggle("is-on", n === i);
        t.classList.toggle("is-past", n < i);
        tabs[n].setAttribute("aria-current", String(n === i));
      });
    }
  };
  const seen = new IntersectionObserver(
    ([e]) => {
      near = e.isIntersecting;
      fresh = true;
      if (near) tick();
    },
    { rootMargin: "20% 0px" },
  );
  seen.observe(el);
  gsap.ticker.add(tick);

  const goTo = (i: number, seconds: number) =>
    scrollToY(el.offsetTop + (IN + i * TURN) * screen() + 2, seconds);
  const jump = tabs.map((b, i) => {
    const f = () => goTo(i, 1.1);
    b.addEventListener("click", f);
    return f;
  });
  // Outside: drag to turn. A click on a screen flies to it.
  const point = (e: PointerEvent): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
  };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    grab = { x: e.clientX, y: e.clientY, spin: input.spin, far: 0 };
    push = 0;
    if (e.pointerType === "mouse") {
      canvas.setPointerCapture(e.pointerId);
      if (input.enter < 0.5) aim(canvas, "grabbing");
    }
  };
  const move = (e: PointerEvent) => {
    const [x, y] = point(e);
    if (e.pointerType === "mouse") {
      input.nx = x / 2;
      input.ny = -y / 2;
    }
    if (grab) {
      const d = e.clientX - grab.x;
      grab.far = Math.max(grab.far, Math.hypot(d, e.clientY - grab.y));
      if (input.enter < 0.5) {
        const next = grab.spin + (d / innerWidth) * 3.4;
        push = next - input.spin;
        input.spin = next;
      }
    } else if (e.pointerType === "mouse") {
      rest = [x, y];
      hover();
    }
  };
  const up = (e: PointerEvent) => {
    if (!grab) return;
    const still = grab.far < 7;
    grab = null;
    aim(canvas, input.enter < 0.5 ? "grab" : "");
    if (!still)
      return void (
        input.enter < 0.5 &&
        gsap.to(
          { v: push },
          {
            v: 0,
            duration: 1.3,
            ease: "power2.out",
            onUpdate() {
              input.spin += (this.targets()[0] as { v: number }).v;
            },
          },
        )
      );
    const hit = stage ? stage.pick(...point(e)) : -1,
      i = hit % work.length;
    if (hit < 0) return;
    if (i === on) texts[i].querySelector("a")!.click();
    else goTo(i, on < 0 ? 2.2 : 1.1);
  };
  const drop = () => {
      grab = null;
    },
    leave = () => {
      rest = null;
      input.over = -1;
      input.nx = input.ny = 0;
      glow();
    };
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", drop);
  // The Tab key walks through every project: the wall turns to the one whose button has the focus.
  const follow = (e: FocusEvent) => {
    const i = texts.findIndex((t) => t.contains(e.target as Node));
    if (i >= 0 && i !== on && (e.target as HTMLElement).matches(":focus-visible")) goTo(i, 0.8);
  };
  el.addEventListener("focusin", follow);
  ScrollTrigger.refresh();
  return () => {
    stop();
    seen.disconnect();
    gsap.ticker.remove(tick);
    tabs.forEach((b, i) => b.removeEventListener("click", jump[i]));
    el.removeEventListener("focusin", follow);
    canvas.removeEventListener("pointerleave", leave);
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up);
    canvas.removeEventListener("pointercancel", drop);
    head.removeAttribute("style");
    el.classList.remove("is-live", "is-deep", "is-on");
  };
}
