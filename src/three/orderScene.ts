import * as THREE from "three";
import { calm, gsap } from "@/lib/motion";
import type { Paint } from "@/data/order";
import { drawChip, drawLetter, drawPhone, drawSite, PHONE, SITE, useFont } from "@/ui/orderArt";
import { breathe } from "@/ui/tiles3d";
import { clear, face, makeRenderer, slab, studio, type Stage } from "./kit";

export type OrderInput = { type: number; name: string; paint: Paint; nx: number; ny: number };
export type OrderStage = Stage & {
  /** The name or the colour changed. */ paint: (push: number) => void;
  /** Another kind of work: the screen turns around once. */ turn: () => void;
  /** The message is on its way. */ sent: () => void;
};

const W = 5.6,
  H = 3.5,
  PW = 1.32,
  PH = 2.7;
/** A screen and a phone hang in the air and show the site of the visitor. Pieces of that site stand in front of them. */
export async function orderScene(canvas: HTMLCanvasElement, input: OrderInput): Promise<OrderStage> {
  const renderer = makeRenderer(canvas, true),
    scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(27, 1, 0.5, 60),
    still = calm();
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.85;
  const sun = new THREE.DirectionalLight("#fff3e6", 1.7);
  sun.position.set(-4, 7, 9);
  scene.add(sun);
  await document.fonts.ready;
  useFont(getComputedStyle(document.body).fontFamily);
  await breathe();

  const sheet = (w: number, h: number) => {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    const map = new THREE.CanvasTexture(el);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return { c: el.getContext("2d")!, map };
  };
  const body = new THREE.MeshStandardMaterial({ color: "#171c2b", roughness: 0.32, metalness: 0.65 }),
    edge = new THREE.MeshStandardMaterial({ roughness: 0.5 }),
    pale = new THREE.MeshStandardMaterial({ color: "#d3c8b6", roughness: 0.6 });
  const glass = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map, toneMapped: false });
  const rig = new THREE.Group(),
    front = new THREE.Group();
  scene.add(rig);
  rig.add(front);

  const site = sheet(...SITE),
    mobile = sheet(...PHONE);
  const screen = new THREE.Group(),
    phone = new THREE.Group();
  const case_ = new THREE.Mesh(slab(W + 0.2, H + 0.2, 0.22, 0.24, 0.05), body),
    view = new THREE.Mesh(face(W, H, 0.15), glass(site.map));
  case_.position.z = -0.23;
  view.position.z = 0.002;
  screen.add(case_, view);
  const shell = new THREE.Mesh(slab(PW + 0.13, PH + 0.13, 0.16, 0.24, 0.05), body),
    glass2 = new THREE.Mesh(face(PW, PH, 0.17), glass(mobile.map));
  shell.position.z = -0.17;
  glass2.position.z = 0.002;
  phone.add(shell, glass2);
  phone.position.set(W / 2 - 0.12, -0.92, 0.95);
  rig.add(screen, phone);

  // A solid letter: many thin cuts of the same glyph, one behind the other. It works for any alphabet.
  const glyph = sheet(256, 256),
    solid = new THREE.Group(),
    side = new THREE.MeshStandardMaterial({
      map: glyph.map,
      alphaTest: 0.5,
      roughness: 0.45,
      side: THREE.DoubleSide,
    }),
    top = new THREE.MeshStandardMaterial({
      map: glyph.map,
      alphaTest: 0.5,
      color: "#fbf7f0",
      roughness: 0.35,
      side: THREE.DoubleSide,
    }),
    leaf = new THREE.PlaneGeometry(2.1, 2.1);
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(leaf, i === 0 || i === 25 ? top : side);
    m.position.z = (i / 25 - 0.5) * 0.62;
    solid.add(m);
  }

  type Chip = { group: THREE.Group; at: THREE.Vector3; art?: () => void };
  const chip = (
    kind: string,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    rim: THREE.Material = pale,
    d = 0.16,
  ): Chip => {
    const s = sheet(Math.round(w * 200), Math.round(h * 200)),
      group = new THREE.Group(),
      r = Math.min(0.17, h / 3);
    const block = new THREE.Mesh(slab(w, h, d, r, 0.035), rim),
      skin = new THREE.Mesh(face(w - 0.05, h - 0.05, r - 0.02), glass(s.map));
    block.position.z = -d - 0.003;
    group.add(block, skin);
    return {
      group,
      at: new THREE.Vector3(x, y, z),
      art: () => {
        drawChip(s.c, s.c.canvas.width, s.c.canvas.height, kind, input.paint);
        s.map.needsUpdate = true;
      },
    };
  };
  // A play button for the film, and a megaphone for the ad.
  const solidPaint = (color: string) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.35, side: THREE.DoubleSide });
  const playKey = (): Chip => {
    const group = new THREE.Group(),
      plate = new THREE.Mesh(slab(0.95, 0.95, 0.2, 0.24, 0.05), solidPaint("#ff6b2c")),
      sign = new THREE.Mesh(
        new THREE.ExtrudeGeometry(
          new THREE.Shape(
            [
              [-0.15, -0.22],
              [0.24, 0],
              [-0.15, 0.22],
            ].map(([x, y]) => new THREE.Vector2(x, y)),
          ),
          { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 },
        ),
        solidPaint("#0d1019"),
      );
    sign.position.z = 0.2;
    group.add(plate, sign);
    return { group, at: new THREE.Vector3(-1.95, 1.5, 0.6) };
  };
  const megaphone = (): Chip => {
    const group = new THREE.Group(),
      horn = new THREE.Group(),
      part = (g: THREE.BufferGeometry, x: number, color: string) => {
        const m = new THREE.Mesh(g.rotateZ(Math.PI / 2), solidPaint(color));
        m.position.x = x;
        horn.add(m);
      };
    part(new THREE.CylinderGeometry(0.17, 0.62, 1, 36, 1, true), 0.3, "#ff6b2c");
    part(new THREE.CylinderGeometry(0.18, 0.21, 0.42, 28), -0.36, "#1c2750");
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 10, 40), pale);
    rim.rotation.y = Math.PI / 2;
    rim.position.x = 0.8;
    const grip = new THREE.Mesh(slab(0.2, 0.52, 0.18, 0.08, 0.03), solidPaint("#1c2750"));
    grip.position.set(-0.32, -0.4, -0.09);
    horn.add(rim, grip);
    horn.rotation.set(0.1, 0.5, 0.28);
    group.add(horn);
    return { group, at: new THREE.Vector3(-2.2, 1.5, 0.75) };
  };
  const bars: THREE.Mesh[] = [];
  const barSet = (): Chip => {
    const group = new THREE.Group();
    [0.5, 0.82, 0.62, 1.12, 0.92, 1.42].forEach((h, i) => {
      const m = new THREE.Mesh(slab(0.36, 0.36, 1, 0.07, 0.03), i === 5 ? edge : pale);
      m.rotation.x = -Math.PI / 2;
      m.scale.z = h;
      m.position.x = i * 0.56;
      group.add(m);
      bars.push(m);
    });
    return { group, at: new THREE.Vector3(-1.2, -1.52, 0.5) };
  };
  const arrow = new THREE.Mesh(
    new THREE.ExtrudeGeometry(
      new THREE.Shape(
        [
          [0, 0],
          [0.78, -0.31],
          [0.44, -0.44],
          [0.31, -0.78],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
      ),
      { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 },
    ),
    new THREE.MeshStandardMaterial({ color: "#ff6b2c", roughness: 0.35 }),
  );
  const pointer = new THREE.Group();
  pointer.add(arrow);
  const sets: Chip[][] = [
    [
      {
        group: solid,
        at: new THREE.Vector3(-0.3, -0.72, 1.1),
        art: () => {
          drawLetter(glyph.c, 256, input.name);
          glyph.map.needsUpdate = true;
        },
      },
    ],
    [
      chip("open", 1.55, 0.5, -1.7, 1.86, 0.5),
      chip("find", 1.35, 0.98, -2.05, -1.42, 0.7),
      chip("order", 2.3, 0.58, 0.15, -1.86, 1.0, edge),
    ],
    [
      chip("ask", 2.2, 0.54, -1.5, 0.78, 0.6),
      chip("reply", 2.3, 0.56, -0.9, -1.92, 0.95, edge),
      chip("done", 2.0, 0.5, 1.3, 1.9, 0.45),
    ],
    [barSet()],
    [
      chip("main", 0.74, 0.74, -2.1, 1.84, 0.5, edge),
      chip("dark", 0.74, 0.74, -1.25, 1.96, 0.62),
      chip("sand", 0.74, 0.74, -0.4, 1.84, 0.5),
      { group: pointer, at: new THREE.Vector3(0.62, -0.05, 0.75) },
    ],
    [chip("ask", 2.2, 0.54, -1.7, 1.84, 0.6), chip("reply", 2.3, 0.56, -0.6, -1.92, 0.95, edge)],
    [playKey(), chip("caption", 2.2, 0.54, 0.1, -1.92, 0.9)],
    [megaphone(), chip("near", 2.5, 0.54, -0.2, -1.92, 0.9)],
  ];
  const pop = sets.map((s) => s.map(() => ({ k: 0 })));
  sets.forEach((s) =>
    s.forEach((c) => {
      c.group.position.copy(c.at);
      front.add(c.group);
    }),
  );

  const shade = sheet(256, 64);
  {
    const g = shade.c.createRadialGradient(128, 128, 4, 128, 128, 124);
    g.addColorStop(0, "rgba(5,6,12,0.5)");
    g.addColorStop(1, "rgba(5,6,12,0)");
    shade.c.scale(1, 0.25);
    shade.c.fillStyle = g;
    shade.c.fillRect(0, 0, 256, 256);
  }
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(8.4, 1.5),
    new THREE.MeshBasicMaterial({ map: shade.map, transparent: true, depthWrite: false }),
  );
  floor.position.set(0.2, -2.95, -0.6);
  scene.add(floor);

  let type = input.type;
  const art = () => {
    drawSite(site.c, type, input.name, input.paint);
    site.map.needsUpdate = true;
    drawPhone(mobile.c, type, input.name, input.paint);
    mobile.map.needsUpdate = true;
    edge.color.set(input.paint.dark);
    side.color.set(input.paint.main);
    sets[type].forEach((c) => c.art?.());
  };
  const show = (n: number, delay = 0) =>
    pop[n].forEach((p, i) => {
      gsap.killTweensOf(p);
      if (still) p.k = 1;
      else gsap.to(p, { k: 1, duration: 1, delay: delay + i * 0.11, ease: "back.out(1.9)" });
    });
  const hide = (n: number) =>
    pop[n].forEach((p) => {
      gsap.killTweensOf(p);
      if (still) p.k = 0;
      else gsap.to(p, { k: 0, duration: 0.28, ease: "power2.in" });
    });
  const s = { turn: 0, nod: 0, vel: 0, x: 0, y: 0, up: still ? 0 : -5.5, fly: 0 };
  art();
  await renderer.compileAsync(scene, camera);
  [site.map, mobile.map, glyph.map].forEach((t) => renderer.initTexture(t));
  if (still) show(type);
  else {
    gsap.to(s, { up: 0, duration: 1.5, ease: "settle" });
    show(type, 0.75);
  }

  return {
    size(w, h, dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const half = Math.tan((27 / 2) * (Math.PI / 180)),
        wide = w / h > 1.25;
      camera.position.set(0, 0.35, Math.max((wide ? 5.3 : 6) / 2 / half, 7.7 / 2 / half / camera.aspect));
      camera.lookAt(0.12, -0.12, 0);
      camera.updateProjectionMatrix();
    },
    draw(dt, time) {
      const k = 1 - Math.exp(-dt * 5);
      s.x += (input.nx - s.x) * k;
      s.y += (input.ny - s.y) * k;
      s.vel += (-s.nod * 130 - s.vel * 11) * dt;
      s.nod += s.vel * dt;
      const float = still ? 0 : Math.sin(time * 0.9) * 0.07;
      rig.rotation.set(s.nod + s.y * 0.12, -0.3 + s.x * 0.26 + s.turn, -0.015 + s.fly * 0.25);
      rig.position.set(s.fly * 1.2, float + s.up + s.fly * 1.4, -s.fly * 2);
      phone.position.y = -0.92 + (still ? 0 : Math.sin(time * 0.9 + 1.4) * 0.06);
      phone.rotation.y = 0.12 + s.x * 0.12;
      sets.forEach((set, n) =>
        set.forEach((c, i) => {
          const p = pop[n][i].k;
          c.group.visible = p > 0.01;
          if (!c.group.visible) return;
          c.group.scale.setScalar(Math.max(0.001, p));
          c.group.position.set(
            c.at.x + s.x * 0.12 * c.at.z,
            c.at.y + (still ? 0 : Math.sin(time * 1.1 + i * 1.7 + n) * 0.05),
            c.at.z - (1 - Math.min(1, p)) * 0.7,
          );
        }),
      );
      solid.rotation.set(s.y * 0.25, (still ? 0.5 : Math.sin(time * 0.7) * 0.75) + s.x * 0.5, 0);
      if (type === 4 && !still) pointer.position.x += Math.sin(time * 0.8) * 0.35;
      floor.material.opacity = 1 - Math.min(1, Math.abs(s.up) / 3 + s.fly);
      renderer.render(scene, camera);
    },
    paint(push) {
      art();
      if (!still) s.vel += push;
    },
    turn() {
      const old = type;
      if (old === input.type) return;
      hide(old);
      if (still) {
        type = input.type;
        art();
        show(type);
        return;
      }
      gsap.killTweensOf(s, "turn");
      // The new site is painted while the back of the screen faces the visitor.
      let done = false;
      const from = s.turn % (Math.PI * 2);
      gsap.fromTo(
        s,
        { turn: from },
        {
          turn: Math.PI * 2,
          duration: 1.15,
          ease: "travel",
          onUpdate: () => {
            if (!done && s.turn > from + (Math.PI * 2 - from) * 0.45) {
              done = true;
              type = input.type;
              art();
              show(type, 0.3);
            }
          },
          onComplete: () => {
            s.turn = 0;
          },
        },
      );
      sets.forEach((_, n) => n !== input.type && hide(n));
    },
    sent() {
      if (!still)
        gsap
          .timeline()
          .to(s, { fly: 1, duration: 0.7, ease: "travel" })
          .to(s, { fly: 0, duration: 1.3, ease: "settle" }, "+=0.25");
    },
    end() {
      gsap.killTweensOf(s);
      pop.flat().forEach((p) => gsap.killTweensOf(p));
      clear(scene, renderer);
    },
  };
}
