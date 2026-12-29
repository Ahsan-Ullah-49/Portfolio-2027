import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { gsap } from "@/lib/motion";
import font from "@/data/name.json";
import { tileBlock } from "@/ui/tiles3d";
import { clear, makeRenderer, picture, studio, type Stage } from "./kit";

/** The page tells the scene where the pointer is and how far it has scrolled. */
export type HeroInput = { nx: number; ny: number; out: number; still: boolean };
export type HeroStage = Stage & {
  press: (id: string) => void;
  pick: (x: number, y: number) => string | null;
  bang: (x: number, y: number) => void;
  over: (id: string | null) => void;
  tint: (light: string, side: string) => void;
  open: () => void;
};

const DEG = Math.PI / 180,
  FOV = 28,
  FAR = 5 / Math.tan((FOV / 2) * DEG);
/** Tool, place and size. The places on a wide screen are measured from him. Units: the screen is 10 high. */
type Home = [string, number, number, number, number];
const wideTiles: Home[] = [
  ["react", -2.45, 0.75, 0.5, 1.1],
  ["premiere", 2.55, 0.95, -0.2, 0.98],
  ["gsap", 3.0, -1.55, 0.5, 0.8],
  ["javascript", -3.5, -0.28, 0.4, 0.8],
  ["tailwind", -2.75, -2.95, 1.4, 0.88],
  ["github", 2.9, -2.9, 1.4, 0.9],
  ["figma", 3.5, -0.3, 0.2, 0.84],
];
const tallTiles: Home[] = [
  ["react", -1.72, 0.95, 0.9, 0.74],
  ["premiere", 1.75, 1.1, 0.8, 0.7],
  ["gsap", -1.9, -0.98, 1.1, 0.54],
  ["tailwind", 1.9, -0.86, 1.2, 0.56],
  ["javascript", -1.98, 0.02, 0.9, 0.5],
  ["github", 1.98, 0.16, 0.9, 0.5],
  ["figma", 0.95, 1.75, 0.4, 0.5],
];

export function letter(d: string, cap: number) {
  const k = 1 / cap,
    shapes = new SVGLoader()
      .parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`)
      .paths.flatMap((p) => p.toShapes());
  const g = new THREE.ExtrudeGeometry(shapes, {
    depth: 0.3 / k,
    bevelEnabled: true,
    bevelThickness: 0.035 / k,
    bevelSize: 0.022 / k,
    bevelOffset: -0.012 / k,
    bevelSegments: 3,
    curveSegments: 10,
  });
  g.scale(k, k, k);
  g.translate(0, -0.5, -0.15);
  return g;
}

export async function heroScene(canvas: HTMLCanvasElement, input: HeroInput): Promise<HeroStage> {
  const renderer = makeRenderer(canvas),
    scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 80);
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  scene.background = new THREE.Color("#0d1019");
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.55;

  const me = await picture("/me/ahsan.webp", renderer);

  // The wall behind him: round slats, lit from behind his shoulders.
  const slats = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.21, 0.21, 18, 14, 1, true, -Math.PI / 2, Math.PI),
    new THREE.MeshLambertMaterial({ color: "#6a5345" }),
    76,
  );
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 76; i++) slats.setMatrixAt(i, m4.makeTranslation((i - 37.5) * 0.45, 0, -4.2));
  slats.receiveShadow = true;
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 18),
    new THREE.MeshBasicMaterial({ color: "#07080d" }),
  );
  back.position.z = -4.2;
  scene.add(slats, back);

  const warm = new THREE.PointLight("#ff8438", 0, 20, 2),
    cool = new THREE.PointLight("#5f7fe0", 0, 22, 1.7);
  warm.position.set(0, 0.8, -1.7);
  cool.position.set(-9, 4, 2);
  const key = new THREE.DirectionalLight("#fff0e2", 0);
  key.position.set(-3.5, 6.5, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 6, bottom: -7, near: 1, far: 26 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 4;
  scene.add(warm, cool, key);

  // His name, cut out of solid letters: cream in front, orange on the sides.
  const front = new THREE.MeshStandardMaterial({
      color: "#fff6ea",
      roughness: 0.3,
      emissive: "#ffe9d2",
      emissiveIntensity: 0.3,
    }),
    side = new THREE.MeshStandardMaterial({
      color: "#ff5714",
      roughness: 0.45,
      emissive: "#ff4a08",
      emissiveIntensity: 0.22,
    });
  const shapes = Object.fromEntries(Object.entries(font.glyphs).map(([c, g]) => [c, letter(g.d, font.cap)]));
  const words = ["AHSAN", "ULLAH"].map((w, n) => {
    let x = 0;
    const letters = [...w].map((c, i) => {
      const width = font.glyphs[c as "A"].w / font.cap,
        paint = [front.clone(), side.clone()],
        mesh = new THREE.Mesh(shapes[c], paint),
        pivot = new THREE.Group();
      mesh.position.x = -width / 2;
      mesh.castShadow = true;
      pivot.add(mesh);
      mesh.userData.id = `letter-${n * 5 + i}`;
      const l = {
        pivot,
        mesh,
        paint,
        hop: 0,
        near: 0,
        x: x + width / 2,
        rx: 0,
        ry: 0,
        vx: 0,
        vy: 0,
        show: input.still ? 1 : 0,
        spin: 0,
      };
      x += width;
      return l;
    });
    const group = new THREE.Group();
    letters.forEach((l) => {
      l.pivot.position.x = l.x - x / 2;
      group.add(l.pivot);
    });
    scene.add(group);
    return { group, letters, width: x };
  });

  const all = words.flatMap((w) => w.letters);

  // Chips that fly off when something is hit. They are kept and used again.
  const CHIPS = 90,
    chips = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), CHIPS),
    dummy = new THREE.Object3D(),
    tone = new THREE.Color("#ff5714"),
    cream = new THREE.Color("#fff1e0");
  const bits = Array.from({ length: CHIPS }, () => ({
    p: new THREE.Vector3(),
    v: new THREE.Vector3(),
    r: new THREE.Euler(),
    life: 0,
    size: 0,
  }));
  chips.frustumCulled = false;
  chips.visible = false;
  for (let i = 0; i < CHIPS; i++) {
    chips.setColorAt(i, cream);
    chips.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
  }
  scene.add(chips);
  let next = 0;
  const burst = (at: THREE.Vector3, count: number, power: number) => {
    for (let k = 0; k < count; k++) {
      const i = next++ % CHIPS,
        b = bits[i],
        a = Math.random() * Math.PI * 2,
        s = power * (0.4 + Math.random() * 0.8);
      b.p.copy(at);
      b.v.set(Math.cos(a) * s, Math.sin(a) * s + power * 0.35, 1 + Math.random() * power * 0.7);
      b.r.set(a, a * 2, 0);
      b.life = 1;
      b.size = 0.08 + Math.random() * 0.2;
      chips.setColorAt(i, k % 3 ? tone : cream);
    }
    chips.instanceColor!.needsUpdate = true;
  };
  /** Pushes the letters near a point away from it, and the push fades with the distance. */
  const shake = (at: THREE.Vector3, power: number) =>
    words.forEach((w) =>
      w.letters.forEach((l) => {
        const s = w.group.scale.x,
          dx = w.group.position.x + l.pivot.position.x * s - at.x,
          dy = w.group.position.y - at.y,
          d = Math.hypot(dx, dy),
          f = Math.max(0, 1 - d / 7) * power;
        gsap.delayedCall(d * 0.045, () => {
          l.vy += Math.sign(dx || 1) * f * 7;
          l.vx += (Math.random() - 0.5) * f * 9;
        });
      }),
    );

  const person = new THREE.Mesh(
    new THREE.PlaneGeometry(996 / 1324, 1),
    new THREE.MeshBasicMaterial({ map: me, transparent: true, toneMapped: false, alphaTest: 0.02 }),
  );
  person.position.z = 0;
  scene.add(person);

  const tiles = wideTiles.map(([id]) => {
    const g = tileBlock(id, true);
    g.children[0].castShadow = true;
    g.traverse((o) => {
      o.userData.id = id;
    });
    scene.add(g);
    // `pop` brings a tile forward. `o` is how far it is pushed from its place, `v` how fast it moves.
    return {
      id,
      g,
      show: input.still ? 1 : 0,
      pop: 0,
      spin: 0,
      near: 0,
      o: new THREE.Vector3(),
      v: new THREE.Vector3(),
    };
  });
  const ray = new THREE.Raycaster(),
    spot = new THREE.Vector3(),
    point = new THREE.Vector2();
  let over: string | null = null;

  /** `far` is how much of the way in is still left for the camera and for him. */
  const on = { light: input.still ? 1 : 0, far: input.still ? 0 : 1 };
  let frame = 0,
    phone = false,
    W = 1,
    half = 8,
    nx = 0,
    ny = 0,
    out = 0,
    time = 0,
    home = 0;
  const mouse = new THREE.Vector3(),
    way = new THREE.Vector3();

  function place() {
    const near = (FAR + 1.5) / FAR;
    if (phone) {
      words.forEach((w, i) => {
        const s = Math.min((half * 1.86 * near) / w.width, W > 0.62 ? 1.06 : 1.25);
        w.group.scale.setScalar(s);
        w.group.position.set(0, i ? 2.47 : 2.54 + s * 1.12, -1.5);
      });
      person.scale.setScalar(5.7);
      person.position.set(0.12, (home = -1.18), 0);
      return;
    }
    // His name runs over the whole wall behind him, high enough that his head only touches it.
    const space = 0.4,
      all = words[0].width + words[1].width + space,
      s = Math.min((half * 1.9 * near) / all, 2.3),
      from = (-all * s) / 2;
    words.forEach((w, i) => {
      w.group.scale.setScalar(s);
      w.group.position.set(
        from + (i ? words[0].width + space + w.width / 2 : w.width / 2) * s,
        2.72 * near,
        -1.5,
      );
    });
    person.scale.setScalar(7.3);
    person.position.set(Math.min(half * 0.47, 4.3), (home = -1.8), 0);
  }

  const stage: HeroStage = {
    size(w, h, dpr) {
      W = w / h;
      half = 5 * W;
      phone = W < 0.95;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = W;
      camera.updateProjectionMatrix();
      place();
    },
    draw(dt) {
      time += dt;
      const ease = Math.min(1, dt * 4.5);
      nx += (input.nx - nx) * ease;
      ny += (input.ny - ny) * ease;
      out += (input.out - out) * Math.min(1, dt * 9);
      if (input.still) out = 0;
      // Scrolling moves the camera into the room.
      camera.position.set(nx * 1.5, 1.15 - ny * 0.7 + out * 2.6 + on.far * 1.4, FAR - out * 7.5 + on.far * 5);
      person.position.y = home - on.far * 2.6;
      person.rotation.z = on.far * 0.05;
      camera.lookAt(nx * 0.25, 0.05 + out * 1.3, -out * 2);
      key.intensity = 1.5 * on.light;
      warm.intensity = 62 * on.light;
      cool.intensity = 26 * on.light;
      scene.environmentIntensity = 0.55 * on.light;
      warm.position.x = person.position.x * 0.72 + nx * 6;
      warm.position.y = 0.6 - ny * 2.4;

      // Where the pointer touches the plane of the name: the letters there lean away.
      way
        .set(input.nx * 2, -input.ny * 2, 0.5)
        .unproject(camera)
        .sub(camera.position)
        .normalize();
      mouse.copy(camera.position).addScaledVector(way, (-1.5 - camera.position.z) / way.z);
      words.forEach((w, n) =>
        w.letters.forEach((l, i) => {
          const s = w.group.scale.x,
            dx = w.group.position.x + l.pivot.position.x * s - mouse.x,
            dy = w.group.position.y - mouse.y,
            pull = input.nx || input.ny ? Math.max(0, 1 - Math.hypot(dx, dy) / (s * 1.7)) : 0;
          l.vx += ((-Math.sign(dy || 1) * pull * 0.5 - l.rx) * 70 - l.vx * 9) * dt;
          l.vy += ((Math.sign(dx || 1) * pull * 0.85 - l.ry) * 70 - l.vy * 9) * dt;
          l.rx += l.vx * dt;
          l.ry += l.vy * dt;
          const far = 1 - l.show,
            side = n ? 1 : -1,
            leave = out * out;
          l.near += ((over === l.mesh.userData.id ? 1 : 0) - l.near) * Math.min(1, dt * 10);
          l.pivot.rotation.set(
            l.rx + far * -1.9 + leave * 0.8 * (i % 2 ? 1 : -1),
            l.ry + l.spin + leave * side * 1.2,
            0,
          );
          l.pivot.position.y =
            far * -2.4 +
            Math.sin(time * 0.7 + i * 0.9 + n * 2) * 0.018 +
            l.hop * 0.16 +
            leave * (0.5 + (i % 3) * 0.35);
          l.pivot.position.z =
            -far * 1.6 + pull * 0.2 + l.near * 0.22 + l.hop * 0.9 + leave * (1.4 + (i % 2));
          l.pivot.visible = l.show > 0.01;
        }),
      );

      person.material.color.setScalar(0.12 + 0.88 * on.light);

      let flying = false;
      bits.forEach((b, i) => {
        if (b.life <= 0) return;
        flying = true;
        b.life -= dt * 0.75;
        b.v.y -= 11 * dt;
        b.p.addScaledVector(b.v, dt);
        b.r.x += dt * 7;
        b.r.y += dt * 5;
        dummy.position.copy(b.p);
        dummy.rotation.copy(b.r);
        dummy.scale.setScalar(Math.max(0, b.size * Math.min(1, b.life * 2.5)));
        dummy.updateMatrix();
        chips.setMatrixAt(i, dummy.matrix);
      });
      chips.visible = flying;
      if (flying) chips.instanceMatrix.needsUpdate = true;

      const homes = phone ? tallTiles : wideTiles;
      tiles.forEach((t, i) => {
        const h = homes.find((x) => x[0] === t.id),
          b = i % 2 ? 1 : -1,
          away = 1 - t.show;
        t.near += ((over === t.id ? 1 : 0) - t.near) * Math.min(1, dt * 9);
        t.g.visible = !!h && t.show > 0.01;
        if (!input.still) {
          t.v.addScaledVector(t.o, -46 * dt).multiplyScalar(Math.exp(-5 * dt));
          t.o.addScaledVector(t.v, dt);
        }
        if (!h || !t.g.visible) return;
        const x = phone
          ? h[1]
          : Math.min(half * 0.93 - h[4] / 2, person.position.x + h[1] * Math.min(1.08, half / 8.89));
        t.g.position
          .set(
            x * (phone ? 1 - t.pop * 0.24 : 1) +
              (phone ? 0 : Math.sign(h[1]) * t.pop * (h[1] < 0 ? 0.55 : 0)) -
              h[1] * away * 0.7 +
              nx * h[3] * 0.32 * (1 + out * 3) +
              h[1] * out * 0.6,
            h[2] + (input.still ? 0 : Math.sin(time * 0.8 + i * 1.7) * 0.08) - away * 2.5 + out * 1.5 * b,
            h[3] + out * 4 + t.pop * 1.7,
          )
          .add(t.o);
        t.g.rotation.set(
          0.2 + ny * 0.4 + Math.sin(time * 0.6 + i * 2.1) * 0.09 + out * 1.6 - t.o.y * 0.5,
          -b * 0.36 * (1 - t.pop) +
            nx * 0.5 +
            Math.cos(time * 0.5 + i) * 0.12 +
            away * 5 +
            out * 2 * b +
            t.spin +
            t.o.x * 0.5,
          b * 0.13,
        );
        t.g.scale.setScalar(Math.max(0.001, h[4] * t.show * (1 + t.pop * 0.28 + t.near * 0.14)));
      });

      // Shadows move slowly, so every second frame is enough.
      renderer.shadowMap.needsUpdate = frame++ % 2 === 0;
      renderer.render(scene, camera);
    },
    /** A tile jumps forward and turns once, and the tiles near it are pushed away. */
    press(id) {
      if (input.still) return;
      if (id.startsWith("letter-")) {
        const l = all[Number(id.slice(7))],
          from = l.mesh.getWorldPosition(new THREE.Vector3());
        gsap.killTweensOf(l, "hop,spin");
        l.spin %= Math.PI * 2;
        gsap
          .timeline()
          .to(l, { hop: 1, duration: 0.34, ease: "power3.out" })
          .to(l, { hop: 0, duration: 0.9, ease: "bounce.out" });
        gsap.to(l, {
          spin: Math.PI * 2,
          duration: 1.15,
          ease: "settle",
          onComplete: () => {
            l.spin = 0;
          },
        });
        burst(from.setZ(-0.6), 26, 4.8);
        shake(from, 1);
        return;
      }
      const t = tiles.find((x) => x.id === id);
      if (!t) return;
      burst(t.g.position, 12, 3.2);
      gsap.killTweensOf(t);
      gsap
        .timeline()
        .to(t, { pop: 1, duration: 0.42, ease: "back.out(2.4)" })
        .to(t, { pop: 0, duration: 0.9, ease: "power2.inOut" }, 0.9);
      gsap.to(t, { show: 1, duration: 0.3 });
      t.spin %= Math.PI * 2;
      gsap.to(t, {
        spin: Math.PI * 2,
        duration: 1.3,
        ease: "settle",
        onComplete: () => {
          t.spin = 0;
        },
      });
      if (t.g.visible)
        for (const x of tiles)
          if (x !== t && x.g.visible) {
            const d = spot.copy(x.g.position).sub(t.g.position),
              l = d.length();
            if (l < 4.5) x.v.addScaledVector(d.normalize(), (1 - l / 4.5) * 7);
          }
    },
    pick(x, y) {
      ray.setFromCamera(point.set(x, y), camera);
      const tile = ray.intersectObjects(
        [...tiles.filter((t) => t.g.visible).map((t) => t.g.children[0]), ...all.map((l) => l.mesh)],
        false,
      )[0];
      return tile ? (tile.object.userData.id as string) : null;
    },
    /** A click on the empty wall: a knock that runs through the letters and the tiles. */
    bang(x, y) {
      if (input.still) return;
      way.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
      const at = new THREE.Vector3()
        .copy(camera.position)
        .addScaledVector(way, (-1.2 - camera.position.z) / way.z);
      burst(at, 14, 3.4);
      shake(at, 0.8);
      for (const t of tiles)
        if (t.g.visible) {
          const d = spot.copy(t.g.position).sub(at),
            l = d.length();
          if (l < 6) t.v.addScaledVector(d.normalize(), (1 - l / 6) * 6);
        }
    },
    over(id) {
      over = id;
    },
    /** The light on the wall and the sides of the letters take the colour of the words. It runs through the name letter by letter. */
    tint(light, edge) {
      const c = new THREE.Color(light),
        e = new THREE.Color(edge),
        glow = new THREE.Color("#ffe9d2").lerp(c, 0.42),
        face = new THREE.Color("#fff6ea").lerp(c, 0.1);
      const to = (what: THREE.Color, k: THREE.Color, delay: number) =>
        gsap.to(what, {
          r: k.r,
          g: k.g,
          b: k.b,
          duration: 0.8,
          delay,
          ease: "power2.inOut",
          overwrite: true,
        });
      tone.copy(e);
      gsap.to(warm.color, { r: c.r, g: c.g, b: c.b, duration: 1.1, ease: "power2.inOut", overwrite: true });
      all.forEach((l, i) => {
        const [f, sd] = l.paint,
          d = i * 0.055;
        to(f.color, face, d);
        to(f.emissive, glow, d);
        to(sd.color, e, d);
        to(sd.emissive, e, d);
      });
    },
    open() {
      gsap.to(on, { light: 1, duration: 1.5, ease: "power2.inOut" });
      gsap.to(on, { far: 0, duration: 1.9, ease: "settle" });
      words.forEach((w, n) =>
        w.letters.forEach((l, i) =>
          gsap.to(l, { show: 1, duration: 1.35, delay: 0.25 + (n * 5 + i) * 0.06, ease: "settle" }),
        ),
      );
      tiles.forEach((t, i) =>
        gsap.to(t, { show: 1, duration: 1.4, delay: 0.9 + i * 0.09, ease: "back.out(1.3)" }),
      );
    },
    end() {
      gsap.killTweensOf([
        on,
        warm.color,
        ...all.flatMap((l) => l.paint.flatMap((m) => [m.color, m.emissive])),
      ]);
      front.dispose();
      side.dispose();
      clear(scene, renderer);
    },
  };
  return stage;
}
