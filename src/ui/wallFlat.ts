import { gsap, scrollToY, ScrollTrigger } from "@/lib/motion";
import { work } from "@/data/work";

export const TURN = 0.95; // screens of scrolling for each project
const STEP = 40; // degrees between two screens
export const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

/** The round wall for computers without a graphics chip: flat screens, turned with CSS. */
export function wallFlat(el: HTMLElement) {
  const ring = el.querySelector<HTMLElement>(".ring")!,
    screens = [...ring.querySelectorAll<HTMLElement>(".screen")],
    texts = [...el.querySelectorAll<HTMLElement>(".wall-text")],
    bar = el.querySelector<HTMLElement>(".wall-bar i")!;
  let radius = 1,
    now = -1,
    on = -1,
    near = false;
  const place = (p: number) => {
    screens.forEach((s, i) => {
      const off = i - p,
        far = Math.abs(off);
      s.style.visibility = far < 1.7 ? "visible" : "hidden";
      if (far < 1.7) {
        s.style.transform = `translateZ(${radius}px) rotateY(${-off * STEP}deg) translateZ(${-radius}px)`;
        s.style.setProperty("--dim", String(Math.min(0.72, far * 0.72)));
      }
    });
    bar.style.transform = `scaleX(${(p + 1) / work.length})`;
    const i = Math.round(p);
    if (i !== on) {
      on = i;
      texts.forEach((t, n) => {
        t.classList.toggle("is-on", n === i);
        t.classList.toggle("is-past", n < i);
      });
    }
  };
  const size = () => {
    radius = ring.clientWidth * 1.5;
    place(Math.max(0, now));
  };
  const tick = () => {
    if (!near) return;
    const x = Math.min(work.length - 1, Math.max(0, -el.getBoundingClientRect().top / (innerHeight * TURN)));
    // Each project rests in the middle of its turn, and the wall moves between the rests.
    const goal = Math.floor(x) + smooth(((x % 1) - 0.22) / 0.56),
      next = now < 0 || Math.abs(goal - now) < 0.0005 ? goal : now + (goal - now) * 0.24;
    if (next !== now) place((now = next));
  };
  const seen = new IntersectionObserver(
    ([e]) => {
      near = e.isIntersecting;
    },
    { rootMargin: "20% 0px" },
  );
  seen.observe(el);
  el.classList.add("is-live");
  el.style.setProperty("--in", "0");
  size();
  gsap.ticker.add(tick);
  window.addEventListener("resize", size);
  const jump = (e: MouseEvent) => {
    const i = screens.indexOf((e.target as HTMLElement).closest<HTMLElement>(".screen")!);
    if (i < 0 || i === on) return;
    e.preventDefault();
    e.stopPropagation();
    scrollToY(el.offsetTop + i * innerHeight * TURN, 1.1);
  };
  ring.addEventListener("click", jump, true);
  // The Tab key walks through every project: the wall turns to the one whose button has the focus.
  const follow = (e: FocusEvent) => {
    const i = texts.findIndex((t) => t.contains(e.target as Node));
    if (i >= 0 && i !== on && (e.target as HTMLElement).matches(":focus-visible"))
      scrollToY(el.offsetTop + i * innerHeight * TURN, 0.8);
  };
  el.addEventListener("focusin", follow);
  const ctx = gsap.context(
    () =>
      gsap.from(ring, {
        rotateX: 16,
        yPercent: 18,
        scale: 0.86,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top 95%", end: "top top", scrub: true },
      }),
    el,
  );
  ScrollTrigger.refresh();
  return () => {
    seen.disconnect();
    gsap.ticker.remove(tick);
    window.removeEventListener("resize", size);
    ring.removeEventListener("click", jump, true);
    el.removeEventListener("focusin", follow);
    ctx.revert();
    el.classList.remove("is-live");
  };
}
