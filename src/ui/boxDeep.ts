import tiles from "@/data/tiles.json";
import { rooms } from "@/data/tools";
import { mount } from "@/three/kit";
import type { Hit, ToolInput, ToolStage } from "@/three/toolScene";
import { gsap } from "@/lib/motion";
import { point } from "./Cursor";

/** What the section needs from its heap of tools, with or without the keyboard. */
export type Box = { choose: (id: string) => void; stop: () => void };
const name = (id: string) => (id === "enter" ? "Hire me" : tiles.find((t) => t.id === id)!.name);

const hue = (id: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(rooms[id].slice(i, i + 2), 16));
  return (Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI;
};
/** All tools in a new order. The colour of the room makes a clear jump from one to the next. */
const shuffle = () => {
  const rest = tiles.map((t) => t.id).sort(() => Math.random() - 0.5),
    out = [rest.pop()!];
  while (rest.length) {
    const i = rest.findIndex((id) => {
      const d = Math.abs(hue(id) - hue(out.at(-1)!)) % 360;
      return Math.min(d, 360 - d) > 70;
    });
    out.push(...rest.splice(Math.max(0, i), 1));
  }
  return out;
};

/** The keyboard and the heap in real 3D. Until the visitor touches it, it plays by itself: a key goes down and its icon jumps. */
export function boxDeep(
  el: HTMLElement,
  canvas: HTMLCanvasElement,
  onPick: (id: string, self: boolean) => void,
  onEnter: () => void,
  onLeave: () => void,
): Box {
  const input: ToolInput = { rise: 0, wave: -3, over: null, near: null, nx: 0, ny: 0, push: 0 };
  let stage: ToolStage | null = null,
    near = false,
    landed = false,
    mine = false,
    wait = 0,
    turn = 0,
    last = "",
    order = shuffle();
  const stop = mount(
    canvas,
    async () => (stage = await (await import("@/three/toolScene")).toolScene(canvas, input)),
    () => el.classList.add("is-on"),
    "620% 0px",
  );
  const tick = (_: number, ms: number) => {
    if (!near || !stage) return;
    const r = el.getBoundingClientRect(),
      gone = 1 - r.top / innerHeight;
    input.rise = Math.min(1, Math.max(0, (gone - 0.15) / 0.6));
    if (!landed && gone > 0.3) {
      landed = true;
      stage.drop();
      gsap.fromTo(input, { wave: -2.4 }, { wave: 2.4, duration: 1.2, delay: 0.25, ease: "power1.inOut" });
      wait = 0.95;
    }
    if (mine || !landed || document.hidden || gone < 0.55 || r.bottom < innerHeight * 0.5) return;
    wait -= Math.min(ms, 50) / 1000;
    if (wait > 0) return;
    wait = 2.1;
    if (turn === order.length) {
      turn = 0;
      order = shuffle();
    }
    const id = order[turn++];
    stage.choose(id);
    onPick(id, true);
  };
  const seen = new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    // The icons are taken up again when the section is gone, so they fall on every visit.
    if (near || !landed) return;
    landed = mine = false;
    last = "";
    stage?.lift();
    stage?.let();
    stage?.reset();
    onLeave();
  });
  seen.observe(el);
  gsap.ticker.add(tick);

  const choose = (id: string) => {
    mine = true;
    last = id;
    stage?.choose(id);
    onPick(id, false);
  };
  // While the pointer is here, the real keyboard of the visitor works too: a letter picks the next tool with that letter.
  let inside = false;
  const enter = (e: PointerEvent) => {
    inside = e.pointerType === "mouse";
  };
  const type = (e: KeyboardEvent) => {
    if (
      !inside ||
      !stage ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.repeat ||
      !/^[a-z]$/i.test(e.key) ||
      (e.target as HTMLElement).closest?.("input, textarea")
    )
      return;
    const fit = tiles.filter((t) => t.name[0].toLowerCase() === e.key.toLowerCase());
    if (fit.length) choose(fit[(fit.findIndex((t) => t.id === last) + 1) % fit.length].id);
  };
  let down: { hit: Hit; x: number; y: number; far: number } | null = null;
  const at = (e: PointerEvent): [number, number] => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
  };
  const start = (e: PointerEvent) => {
    if (e.button || !stage) return;
    const p = at(e),
      hit = stage.pick(...p);
    if (!hit) {
      mine = true;
      stage.bang(...p);
      return;
    }
    down = { hit, x: e.clientX, y: e.clientY, far: 0 };
    if (e.pointerType === "mouse") canvas.setPointerCapture(e.pointerId);
    if (hit.kind === "tile") {
      stage.grab(hit.id, ...p);
      point(canvas, "grabbing");
    } else stage.press(hit.id, true);
  };
  const move = (e: PointerEvent) => {
    if (!stage) return;
    const p = at(e);
    if (e.pointerType === "mouse") {
      input.push = Math.min(1, input.push + Math.hypot(e.movementX, e.movementY) * 0.014);
      input.nx = p[0];
      input.ny = p[1];
    }
    if (down) {
      down.far = Math.max(down.far, Math.hypot(e.clientX - down.x, e.clientY - down.y));
      if (down.hit.kind === "tile") {
        if (down.far > 7) mine = true;
        stage.drag(...p);
      }
      return;
    }
    if (e.pointerType !== "mouse") return;
    const hit = stage.pick(...p);
    input.over = hit?.kind === "key" ? hit.id : null;
    input.near = hit?.kind === "tile" ? hit.id : null;
    point(canvas, hit ? (hit.kind === "key" ? "pointer" : "grab") : "", hit ? name(hit.id) : "");
  };
  const end = () => {
    if (!down || !stage) return;
    const { hit, far } = down;
    down = null;
    stage.lift();
    stage.let();
    point(canvas, "");
    if (far > 7) return;
    if (hit.id === "enter") onEnter();
    else choose(hit.id);
  };
  const cancel = () => {
      down = null;
      stage?.lift();
      stage?.let();
    },
    leave = () => {
      inside = false;
      input.over = input.near = null;
      input.nx = input.ny = 0;
      if (!down) point(canvas, "");
    };
  canvas.addEventListener("pointerdown", start);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("pointerenter", enter);
  window.addEventListener("keydown", type);
  return {
    choose,
    stop() {
      stop();
      seen.disconnect();
      gsap.ticker.remove(tick);
      gsap.killTweensOf(input);
      el.classList.remove("is-on");
      canvas.removeEventListener("pointerdown", start);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", end);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointerenter", enter);
      window.removeEventListener("keydown", type);
    },
  };
}
