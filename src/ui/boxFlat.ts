import Matter from "matter-js";
import tiles from "@/data/tiles.json";
import { calm } from "@/lib/motion";
import type { Box } from "./boxDeep";
import { point } from "./Cursor";
import { runTiles } from "./tiles";
import type { Pose } from "./tiles3d";

const ids = tiles.map((t) => t.id);
const { Bodies, Body, Composite, Constraint, Engine, Query } = Matter;

/** The tools without the keyboard: for reduced motion, where the heap is simply there, and for computers without 3D. */
export function boxFlat(canvas: HTMLCanvasElement, onPick: (id: string) => void): Box {
  const still = calm();
  const engine = Engine.create({ gravity: { x: 0, y: 1.5 }, enableSleeping: true });
  let W = 0,
    H = 0,
    size = 100,
    walls: Matter.Body[] = [],
    bodies: Matter.Body[] = [],
    left = 0,
    seenY = scrollY,
    quiet = 0;
  const lean = ids.map(() => ({ x: 0, y: 0 }));
  let wake = 0,
    time = 0;

  const build = () => {
    Composite.clear(engine.world, false);
    size = Math.max(62, Math.min(136, Math.sqrt((W * H) / ids.length) * (W < 760 ? 0.62 : 0.52)));
    const o = { isStatic: true, friction: 0.7 };
    walls = [
      Bodies.rectangle(W / 2, H + 100 - size * 0.06, W * 3, 200, o),
      Bodies.rectangle(size * 0.12 - 100, 0, 200, H * 6, o),
      Bodies.rectangle(W - size * 0.12 + 100, 0, 200, H * 6, o),
    ];
    const row = Math.max(3, Math.floor(W / (size * 1.5)));
    bodies = ids.map((_, i) => {
      const x = ((i % row) + 0.5 + (((i * 37) % 10) / 10 - 0.5) * 0.5) * (W / row),
        y = -size - Math.floor(i / row) * size * 1.5 - ((i * 53) % 7) * size * 0.2;
      return Bodies.rectangle(x, y, size, size, {
        chamfer: { radius: size * 0.22 },
        restitution: 0.32,
        friction: 0.5,
        frictionAir: 0.008,
        density: 0.002,
        angle: ((i * 29) % 12) / 10 - 0.6,
      });
    });
    Composite.add(engine.world, [...walls, ...bodies]);
    // Without motion the pile is simply there.
    if (still) for (let i = 0; i < 500; i++) Engine.update(engine, 1000 / 60);
  };

  let hold: Matter.Constraint | null = null,
    held: Matter.Body | null = null,
    went = 0;
  const at = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const stir = () => {
    bodies.forEach((b) => Matter.Sleeping.set(b, false));
    quiet = 0;
  };
  const kick = (b: Matter.Body, up = 17) => {
    stir();
    Body.setVelocity(b, { x: (W / 2 - b.position.x) * 0.006, y: -up });
    Body.setAngularVelocity(b, b.position.x < W / 2 ? 0.16 : -0.16);
  };
  const hop = (id: string) => {
    if (!still && bodies.length) kick(bodies[ids.indexOf(id)], Math.min(24, Math.sqrt(H) * 0.8));
  };
  const down = (e: PointerEvent) => {
    const p = at(e),
      b = Query.point(bodies, p)[0];
    if (!b) return;
    onPick(ids[bodies.indexOf(b)]);
    if (still) return;
    stir();
    held = b;
    went = 0;
    canvas.setPointerCapture(e.pointerId);
    hold = Constraint.create({
      pointA: p,
      bodyB: b,
      pointB: { x: p.x - b.position.x, y: p.y - b.position.y },
      stiffness: 0.16,
      damping: 0.12,
      length: 0,
    });
    Composite.add(engine.world, hold);
    point(canvas, "grabbing");
  };
  const move = (e: PointerEvent) => {
    const p = at(e);
    if (hold) {
      went += Math.hypot(p.x - hold.pointA.x, p.y - hold.pointA.y);
      hold.pointA = { x: p.x, y: Math.min(p.y, H - 4) };
      quiet = 0;
    } else if (e.pointerType === "mouse") {
      const over = Query.point(bodies, p).length > 0;
      point(canvas, over ? "grab" : "", over ? "Throw" : "");
    }
  };
  const up = () => {
    if (!hold) return;
    Composite.remove(engine.world, hold);
    if (held && went < 8) kick(held, 11);
    hold = held = null;
    point(canvas, "");
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  const stop = runTiles(canvas, {
    ids,
    shadow: 0.42,
    resize: (w, h) => {
      W = w;
      H = h;
      build();
      wake = 0;
      quiet = 0;
    },
    step: (dt) => {
      time += dt;
      const r = canvas.getBoundingClientRect();
      // They wait above the section until it is really in view.
      if (!wake && (still || r.top < innerHeight * 0.55)) wake = 1;
      if (!wake) return null;
      if (!still) {
        const run = scrollY - seenY;
        seenY = scrollY;
        if (Math.abs(run) > 26 && r.top < 40 && r.bottom > innerHeight * 0.6) {
          stir();
          bodies.forEach((b, i) =>
            Body.applyForce(b, b.position, {
              x: 0,
              y: -Math.min(90, Math.abs(run)) * 0.000018 * b.mass * (1 + (i % 3) * 0.4),
            }),
          );
        }
        if (quiet > 40) return null;
        left += dt;
        for (let n = 0; left > 1 / 60 && n < 3; n++, left -= 1 / 60) Engine.update(engine, 1000 / 60);
        if (left > 0.1) left = 0;
        for (const b of bodies)
          if (b.position.y > H + size || b.position.x < -size || b.position.x > W + size) {
            Body.setPosition(b, { x: W / 2, y: -size });
            Body.setVelocity(b, { x: 0, y: 0 });
          }
        quiet = bodies.every((b) => b.isSleeping) ? quiet + 1 : 0;
      }
      return bodies.map((b, i): Pose => {
        const l = lean[i],
          big = b === held ? 1.1 : 1;
        l.x += (Math.max(-0.9, Math.min(0.9, b.velocity.x * 0.07)) - l.x) * 0.16;
        l.y += (Math.max(-0.8, Math.min(0.8, -b.velocity.y * 0.045)) - l.y) * 0.16;
        return {
          id: ids[i],
          x: b.position.x,
          y: b.position.y,
          z: b === held ? 60 : 0,
          size: size * big,
          a: b.angle,
          rx: l.y + 0.05,
          ry: l.x + (i % 2 ? 0.09 : -0.09),
          show: 1,
        };
      });
    },
  });
  return {
    choose: hop,
    stop: () => {
      stop();
      Engine.clear(engine);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    },
  };
}
