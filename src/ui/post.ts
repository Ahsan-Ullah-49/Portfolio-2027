import { gsap } from "@/lib/motion";

const make = (name: string, parent: HTMLElement) => {
  const el = document.createElement("div");
  el.className = name;
  parent.append(el);
  return el;
};

/**
 * The letter on the page is folded twice, goes into its envelope, gets a postmark and flies away.
 * The page keeps the real form. What moves here is a copy that lies on top of everything.
 */
export function post(letter: HTMLElement, stamp: Element, mark: Element, room: Record<string, string>) {
  const at = letter.getBoundingClientRect(),
    wide = Math.min(innerWidth * 0.84, 470, innerHeight * 0.95),
    tall = wide * 0.62,
    third = at.height / 3,
    x = (innerWidth - wide) / 2,
    y = (innerHeight - tall) / 2;
  const all = make("post", document.body);
  all.setAttribute("aria-hidden", "true");
  for (const k in room) all.style.setProperty(k, room[k]);
  const looks = getComputedStyle(letter);
  all.style.fontFamily = looks.fontFamily;
  all.style.setProperty("--hand", looks.getPropertyValue("--hand"));

  const cover = make("post-cover", all);
  Object.assign(cover.style, { width: `${wide}px`, height: `${tall}px`, left: `${x}px`, top: `${y}px` });
  const back = make("post-back", cover),
    sheet = make("post-sheet", all),
    front = make("post-front", cover),
    flap = make("post-flap", cover),
    face = make("post-face", cover);
  face.append(stamp.cloneNode(true));
  const ink = make("post-mark", face);
  ink.append(mark.cloneNode(true));
  const to = make("post-to", face);
  to.innerHTML = "<b>Ahsan Ullah</b><span>Okara</span><span>Pakistan</span>";

  Object.assign(sheet.style, {
    width: `${at.width}px`,
    height: `${at.height}px`,
    left: `${at.left}px`,
    top: `${at.top}px`,
  });
  const folds = [0, 1, 2].map((i) => {
    const part = make("post-part", sheet),
      seen = make("post-seen", part),
      copy = letter.cloneNode(true) as HTMLElement;
    make("post-blank", part);
    copy.querySelectorAll("[id],[name]").forEach((e) => {
      e.removeAttribute("id");
      e.removeAttribute("name");
    });
    copy.inert = true;
    Object.assign(copy.style, { width: `${at.width}px`, height: `${at.height}px`, top: `${-i * third}px` });
    seen.append(copy);
    Object.assign(part.style, { top: `${i * third}px`, height: `${third + 0.5}px` });
    return part;
  });
  letter.style.visibility = "hidden";

  // The middle of the sheet goes to the middle of the envelope, as large as fits into it.
  const size = (wide * 0.9) / at.width,
    high = (tall * 0.8) / third;
  const line = gsap.timeline();
  gsap.set(cover, { y: innerHeight });
  gsap.set(back, { z: -12 });
  gsap.set(front, { z: 14 });
  gsap.set(flap, { rotateX: 180, z: -10, transformOrigin: "50% 0" });
  gsap.set(face, { rotateY: 180, z: -16 });
  gsap.set(ink, { scale: 2.6, autoAlpha: 0, rotate: -14 });
  gsap.set(folds[0], { transformOrigin: "50% 100%", zIndex: 3 });
  gsap.set(folds[2], { transformOrigin: "50% 0", zIndex: 2 });
  line
    .to(folds[2], { rotateX: 179, duration: 0.5, ease: "travel" }, 0)
    .to(folds[0], { rotateX: -179, duration: 0.5, ease: "travel" }, 0.26)
    .to(
      sheet,
      {
        x: innerWidth / 2 - (at.left + at.width / 2),
        y: y - tall * 0.62 - (at.top + at.height / 2) + tall * 0.4,
        scaleX: size,
        scaleY: high,
        rotate: 0,
        duration: 0.75,
        ease: "travel",
      },
      0.4,
    )
    .to(cover, { y: 0, duration: 0.8, ease: "settle" }, 0.55)
    // The sheet lies between the back and the front of the envelope while it goes in.
    .add(() => cover.insertBefore(sheet, front), 1.16)
    .set(sheet, { left: at.left - x, top: at.top - y }, 1.16)
    .to(sheet, { y: `+=${tall * 0.72}`, duration: 0.45, ease: "power2.in" }, 1.2)
    .to(flap, { rotateX: 0, z: 18, duration: 0.4, ease: "travel" }, 1.6)
    .set(sheet, { autoAlpha: 0 }, 1.95)
    .to(cover, { rotateY: 180, duration: 0.7, ease: "travel" }, 1.95)
    .to(ink, { scale: 1, autoAlpha: 1, duration: 0.16, ease: "power3.in" }, 2.62)
    .to(cover, { scale: 0.95, duration: 0.07, yoyo: true, repeat: 1 }, 2.76)
    .to(cover, { x: innerWidth * 0.12, y: 34, rotate: 9, duration: 0.3, ease: "power2.out" }, 3)
    .to(
      cover,
      { x: innerWidth * 0.9, y: -innerHeight, rotate: -24, scale: 0.5, duration: 0.75, ease: "power2.in" },
      3.28,
    );
  const end = () => {
    line.kill();
    all.remove();
    letter.style.visibility = "";
  };
  return { done: new Promise<void>((ok) => line.eventCallback("onComplete", () => ok())), end };
}
