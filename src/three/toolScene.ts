import Matter from "matter-js";
import * as THREE from "three";
import tiles from "@/data/tiles.json";
import { rooms } from "@/data/tools";
import { breathe, tileBlock } from "@/ui/tiles3d";
import { makeKeyboard } from "./keys";
import { clear, makeRenderer, slab, studio, type Stage } from "./kit";

/** `rise` brings the keyboard in, `wave` runs a line of light over the keys, `over` is the key and `near` the icon under the pointer. `push` is how fast the pointer moves: icons near it give way. */
export type ToolInput = {
  rise: number;
  wave: number;
  over: string | null;
  near: string | null;
  nx: number;
  ny: number;
  push: number;
};
export type Hit = { kind: "key" | "tile"; id: string };
export type ToolStage = Stage & {
  /** Lets the icons fall. */ drop: () => void;
  /** Takes the icons back up, so that they can fall again. */ reset: () => void;
  /** Presses the key of a tool, and its icon flies out of the heap and hangs in the air. */ choose: (
    id: string,
  ) => void;
  press: (id: string, hold?: boolean) => void;
  lift: () => void;
  pick: (x: number, y: number) => Hit | null;
  grab: (id: string, x: number, y: number) => void;
  drag: (x: number, y: number) => void;
  let: () => void;
  /** A knock on the floor. Icons near it jump. */ bang: (x: number, y: number) => void;
};

const { Bodies, Body, Composite, Constraint, Engine, Sleeping } = Matter;
/** One unit of the scene is a hundred units of the physics. The heap stands in one upright plane, as wide as the screen. The keyboard lies in front of it, and the air above is free for throwing. */
const U = 100,
  HEAP = -1.9,
  FOV = 30,
  TAN = Math.tan((FOV / 2) * (Math.PI / 180));

export async function toolScene(canvas: HTMLCanvasElement, input: ToolInput): Promise<ToolStage> {
  const renderer = makeRenderer(canvas, true),
    scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(FOV, 1, 1, 140);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  await breathe();
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.75;
  await breathe();
  const key = new THREE.DirectionalLight("#fff1e4", 2.1);
  key.position.set(-6, 13, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.04;
  key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -9, near: 1, far: 40 });
  scene.add(key, key.target);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.ShadowMaterial({ opacity: 0.42 }));
  desk.rotation.x = -Math.PI / 2;
  desk.receiveShadow = true;
  scene.add(desk);

  const family = getComputedStyle(document.body).fontFamily;
  await document.fonts.ready;
  const board = makeKeyboard(family, canvas.clientWidth > canvas.clientHeight),
    rig = new THREE.Group();
  const box = (grow: number, h: number, y: number, color: string) => {
    const m = new THREE.Mesh(
      slab(board.width + grow, board.depth + grow, h, 0.55, 0.1),
      new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.2 }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  // Between the case and its foot runs a strip of light in the colour of the chosen tool, and the light falls on the desk too.
  const lamp = new THREE.MeshStandardMaterial({
      color: "#ff6b2c",
      roughness: 0.35,
      emissive: "#ff6b2c",
      emissiveIntensity: 0.7,
    }),
    strip = box(1.12, 0.17, -0.62, "#ff6b2c"),
    foot = box(1, 0.22, -0.84, "#c9ced8");
  strip.material = lamp;
  rig.add(board.group, box(0.95, 0.66, -0.46, "#141a30"), strip, foot);
  board.group.traverse((o) => {
    o.receiveShadow = true;
  });
  scene.add(rig);
  // Nothing is seen of the floor under the heap but the shadows on it, so the icons and the keyboard stand in one room.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 5),
    new THREE.ShadowMaterial({ opacity: 0.3, depthWrite: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, HEAP - 0.8);
  floor.receiveShadow = true;
  scene.add(floor);
  await breathe();

  const engine = Engine.create({ gravity: { x: 0, y: 2.1 }, enableSleeping: true });
  const icons = [] as {
    id: string;
    group: THREE.Group;
    block: THREE.Object3D;
    body: Matter.Body;
    up: number;
    vel: number;
    away: number;
    near: number;
    spin: number;
    lx: number;
    ly: number;
  }[];
  for (const t of tiles) {
    const group = tileBlock(t.id, true),
      block = group.children[0];
    block.castShadow = true;
    block.userData.id = t.id;
    group.visible = false;
    scene.add(group);
    icons.push({
      id: t.id,
      group,
      block,
      body: Bodies.rectangle(0, 0, 10, 10),
      up: 0,
      vel: 0,
      away: 0,
      near: 0,
      spin: 0,
      lx: 0,
      ly: 0,
    });
    await breathe();
  }
  camera.position.set(0, 9, 16);
  camera.lookAt(0, 1, 0);
  // Everything is drawn once on a tiny canvas, a few pieces at a time, so the first real frame has nothing left to load.
  await renderer.compileAsync(scene, camera);
  renderer.setSize(64, 40, false);
  const warm = () => {
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  };
  rig.visible = false;
  warm();
  await breathe();
  const caps = [...board.group.children],
    shown = caps.map((c) => c.visible);
  caps.forEach((c) => {
    c.visible = false;
  });
  rig.visible = true;
  for (let i = 0; i < caps.length; i += 4) {
    for (let n = i; n < Math.min(i + 4, caps.length); n++) caps[n].visible = shown[n];
    warm();
    await breathe();
  }
  rig.visible = false;
  for (const n of icons) {
    n.group.position.set(0, 1, 0);
    n.group.visible = true;
    warm();
    n.group.visible = false;
    await breathe();
  }
  rig.visible = true;

  let tall = false,
    size = 1.5,
    wide = 8,
    mid = 0,
    keys = 0.8,
    chosen: string | null = null,
    falling = false,
    left = 0,
    busy = 2,
    held: (typeof icons)[number] | null = null,
    hold: Matter.Constraint | null = null,
    sx = 0,
    sy = 0;
  const show = new THREE.Vector3(),
    seat = new THREE.Vector3(),
    tint = new THREE.Color("#ff6b2c");
  const ray = new THREE.Raycaster(),
    plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -HEAP),
    spot = new THREE.Vector3(),
    eye = new THREE.Vector3(),
    aim = new THREE.Vector3(),
    one = new THREE.Vector2();
  const onHeap = (x: number, y: number) => {
    ray.setFromCamera(one.set(x, y), camera);
    return ray.ray.intersectPlane(plane, spot) ? { x: spot.x * U, y: -spot.y * U } : null;
  };
  /** The place in the scene that lies under a point of the screen, at the depth `z`. */
  const under = (x: number, y: number, z: number) => {
    ray.setFromCamera(one.set(x, y), camera);
    return ray.ray.at((z - ray.ray.origin.z) / ray.ray.direction.z, new THREE.Vector3());
  };
  const stir = () => {
    icons.forEach((i) => Sleeping.set(i.body, false));
    busy = 2;
  };

  const build = () => {
    Composite.clear(engine.world, false);
    const o = { isStatic: true, friction: 0.7 },
      s = size * U,
      W = wide * 2 * U;
    Composite.add(engine.world, [
      Bodies.rectangle(mid * U, 100, W * 3, 200, o),
      Bodies.rectangle(mid * U - W / 2 - 100, 0, 200, 9000, o),
      Bodies.rectangle(mid * U + W / 2 + 100, 0, 200, 9000, o),
    ]);
    const row = Math.max(3, Math.floor(W / (s * 1.4))),
      mix = icons
        .map((n) => ({ n, r: Math.random() }))
        .sort((a, b) => a.r - b.r)
        .map((m) => m.n);
    // They fall in another order and from another place every time, and they come in with speed, so the heap is there in less than a second.
    mix.forEach((n, i) => {
      const x = ((i % row) + 0.5 + (Math.random() - 0.5) * 0.6) * (W / row) - W / 2 + mid * U,
        y = -(tall ? 1750 : 800) - Math.floor(i / row) * s * 1.2 - Math.random() * s * 0.9;
      n.body = Bodies.rectangle(x, y, s, s, {
        chamfer: { radius: s * 0.22 },
        restitution: 0.42,
        friction: 0.5,
        frictionAir: 0.008,
        density: 0.002,
        angle: Math.random() * 1.6 - 0.8,
      });
      Body.setVelocity(n.body, { x: 0, y: tall ? 40 : 24 });
      Body.setAngularVelocity(n.body, (Math.random() - 0.5) * 0.12);
      n.away = 0;
      n.up = 0;
      n.vel = 0;
      Composite.add(engine.world, n.body);
    });
    chosen = null;
    busy = 2;
  };
  /** The icon goes back. It drops into the heap when it is above it. */
  const back = (n: (typeof icons)[number]) => {
    Body.setPosition(n.body, {
      x: (mid + (((n.group.position.y * 7) % 1.4) - 0.7) * wide * 0.6) * U,
      y: -(tall ? 9 : 8) * U,
    });
    Body.setAngle(n.body, 0);
    n.away = 2;
  };

  return {
    size(w, h, dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      const aspect = w / h,
        was = tall;
      tall = aspect < 1;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      // On a tall screen everything stands above each other, and the camera looks down more, so the keys stay large enough for a thumb.
      const pitch = tall ? 0.7 : 0.3,
        far = tall ? Math.max(22, 6.9 / (TAN * aspect) + 1.6) : 22;
      size = tall ? 2.0 : aspect < 1.5 ? 1.24 : 1.36;
      aim.set(0, tall ? 8.8 : 2.72, 0);
      eye.set(0, aim.y + far * Math.sin(pitch), far * Math.cos(pitch));
      camera.position.copy(eye);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      const low = new THREE.Vector3(0, 0, HEAP).project(camera).y,
        a = under(-0.97, low, HEAP).x,
        b = under(0.97, low, HEAP).x,
        next = (b - a) / 2;
      seat.copy(under(0, tall ? -0.66 : -0.62, 2.2));
      const reach = tall ? Math.min(0.93, 0.5 / aspect) : Math.min(0.64, 1.14 / aspect);
      keys = (under(reach, 0, 2.2).x - under(-reach, 0, 2.2).x) / (board.width + 1.1);
      show.copy(under(tall ? 0.7 : 0.24, tall ? 0.63 : 0.44, 0.5));
      floor.visible = !tall;
      desk.visible = tall;
      if (Math.abs(next - wide) > 0.05 || was !== tall || icons[0].body.area < 200) {
        wide = next;
        mid = (a + b) / 2;
        build();
      }
      busy = 2;
    },
    draw(dt, time) {
      const k = Math.min(1, dt * 5);
      sx += (input.nx - sx) * k;
      sy += (input.ny - sy) * k;
      camera.position.set(eye.x + sx * 1.1, eye.y - sy * 0.7, eye.z);
      camera.lookAt(aim);
      const r = 1 - (1 - Math.min(1, Math.max(0, input.rise))) ** 3;
      rig.scale.setScalar(keys);
      rig.position.set(seat.x, seat.y - (1 - r) * (tall ? 9 : 5), seat.z + (1 - r) * 6);
      rig.rotation.set((tall ? 0.14 : 0.5) + (1 - r) * 0.9 - sy * 0.05, sx * 0.09, 0);
      lamp.color.lerp(tint, k);
      lamp.emissive.copy(lamp.color);
      input.push *= Math.exp(-dt * 7);
      const hand = input.push > 0.02 && !held ? onHeap(input.nx, input.ny) : null;
      if (r < 1) busy = 1;
      board.step(dt, input.wave, input.over);

      if (falling) {
        left = Math.min(0.1, left + dt);
        for (let n = 0; left > 1 / 60 && n < 3; n++, left -= 1 / 60) {
          // Icons step aside for the pointer.
          if (hand)
            for (const i of icons) {
              if (i.away) continue;
              const dx = i.body.position.x - hand.x,
                dy = i.body.position.y - hand.y,
                d = Math.hypot(dx, dy) || 1,
                f = Math.max(0, 1 - d / (size * U * 1.25)) * input.push;
              if (f > 0.02) {
                Sleeping.set(i.body, false);
                Body.setVelocity(i.body, {
                  x: i.body.velocity.x + (dx / d) * f * 1.5,
                  y: i.body.velocity.y + (dy / d) * f * 1.1 - f * 0.5,
                });
              }
            }
          Engine.update(engine, 1000 / 60);
        }
      }
      let awake = false;
      icons.forEach((n, i) => {
        const b = n.body,
          me = chosen === n.id;
        // A spring lifts the chosen icon over its key and lets it down again.
        n.vel += ((me ? 1 : 0) - n.up) * 95 * dt - n.vel * 11 * dt;
        n.up += n.vel * dt;
        if (!me && !b.isSleeping) awake = true;
        if (me || Math.abs(n.vel) > 0.01) awake = true;
        if (b.position.y > 300 || Math.abs(b.position.x - mid * U) > wide * U + 400) {
          Body.setPosition(b, { x: mid * U, y: -900 });
          Body.setVelocity(b, { x: 0, y: 0 });
        }
        n.lx += (Math.max(-0.8, Math.min(0.8, b.velocity.x * 0.05)) - n.lx) * 0.16;
        n.ly += (Math.max(-0.7, Math.min(0.7, b.velocity.y * 0.035)) - n.ly) * 0.16;
        const g = n.group,
          u = Math.max(0, n.up),
          away = n.away ? Math.min(1, u) : 0;
        if (n.away === 2 && u < 0.06) {
          n.away = 0;
          n.up = n.vel = 0;
          Body.setVelocity(b, { x: 0, y: 8 });
          Body.setAngularVelocity(b, 0.04);
          Composite.add(engine.world, b);
        }
        n.near += ((input.near === n.id && !held ? 1 : 0) - n.near) * Math.min(1, dt * 11);
        n.spin += me ? dt * 0.55 : 0;
        if (!me && n.away === 0) n.spin = 0;
        // Between the heap and its place in the air it flies in a bow.
        const bx = b.position.x / U,
          by = -b.position.y / U,
          bow = Math.sin(away * Math.PI);
        if (n.away)
          g.position.set(
            bx + (show.x - bx) * u,
            by + (show.y + Math.sin(time * 1.6) * 0.07 - by) * u + bow * 0.8,
            HEAP + (show.z - HEAP) * u + bow * 2.6,
          );
        else g.position.set(bx, by, HEAP + n.near * 0.75);
        g.rotation.set(
          n.ly * (1 - away) + 0.04 - n.near * 0.2,
          (n.lx + (i % 2 ? 0.07 : -0.07)) * (1 - away) +
            away * (Math.sin(n.spin * 1.6) * 0.6) +
            away * Math.PI * 2 +
            n.near * 0.42,
          -b.angle * (1 - away),
        );
        g.scale.setScalar(size * (1 + (tall ? 0.12 : 0.55) * u + n.near * 0.1 + (held === n ? 0.1 : 0)));
        g.visible = falling || n.away > 0;
      });
      busy -= dt;
      if (awake || busy > 0) renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
    },
    drop() {
      if (!falling) {
        falling = true;
        stir();
      }
    },
    reset() {
      falling = false;
      build();
      icons.forEach((n) => {
        n.group.visible = false;
      });
      tint.set("#ff6b2c");
      board.stay(null);
    },
    choose(id) {
      board.press(id);
      busy = 2;
      if (id === chosen) {
        icons.find((n) => n.id === id)!.vel += 7;
        return;
      }
      const old = icons.find((n) => n.id === chosen),
        now = icons.find((n) => n.id === id)!;
      if (old) back(old);
      chosen = id;
      now.away = 1;
      now.vel += 2;
      Composite.remove(engine.world, now.body);
      // The knock of the key goes through the floor.
      stir();
      icons.forEach((n, i) => {
        if (!n.away)
          Body.setVelocity(n.body, {
            x: n.body.velocity.x + ((i * 7) % 5) * 0.3 - 0.6,
            y: n.body.velocity.y - 2 - ((i * 13) % 7) * 0.5,
          });
      });
      // The light on the keyboard is the colour of the room, only brighter.
      const hsl = tint.set(rooms[id]).getHSL({ h: 0, s: 0, l: 0 });
      tint.setHSL(hsl.h, Math.max(0.35, hsl.s), 0.52);
      board.stay(id, tint);
    },
    press(id, stay) {
      board.press(id, stay);
      busy = 2;
    },
    lift() {
      board.lift();
      busy = 1;
    },
    pick(x, y) {
      ray.setFromCamera(one.set(x, y), camera);
      const hit = ray.intersectObjects(
        icons.filter((n) => n.group.visible).map((n) => n.block),
        false,
      )[0];
      if (hit) return { kind: "tile", id: hit.object.userData.id };
      const id = board.pick(ray);
      return id ? { kind: "key", id } : null;
    },
    grab(id, x, y) {
      const n = icons.find((i) => i.id === id)!,
        p = onHeap(x, y);
      if (n.away || !p) return;
      stir();
      held = n;
      hold = Constraint.create({
        pointA: p,
        bodyB: n.body,
        pointB: { x: p.x - n.body.position.x, y: p.y - n.body.position.y },
        stiffness: 0.16,
        damping: 0.12,
        length: 0,
      });
      Composite.add(engine.world, hold);
    },
    drag(x, y) {
      const p = onHeap(x, y);
      if (hold && p) {
        hold.pointA = { x: p.x, y: Math.min(p.y, -20) };
        stir();
      }
    },
    let() {
      if (hold) Composite.remove(engine.world, hold);
      hold = held = null;
    },
    bang(x, y) {
      const p = onHeap(x, y);
      if (!p) return;
      stir();
      icons.forEach((n) => {
        if (n.away) return;
        const dx = n.body.position.x - p.x,
          dy = n.body.position.y - p.y,
          d = Math.hypot(dx, dy) || 1,
          f = Math.max(0, 1 - d / 750);
        if (f) {
          Body.setVelocity(n.body, { x: (dx / d) * f * 16, y: (dy / d) * f * 10 - f * 11 });
          Body.setAngularVelocity(n.body, (dx > 0 ? 1 : -1) * f * 0.16);
        }
      });
    },
    end() {
      Engine.clear(engine);
      clear(scene, renderer);
    },
  };
}
