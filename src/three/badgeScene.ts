import * as THREE from "three";
import { leaf, letter } from "@/ui/Mark";
import { breathe } from "@/ui/tiles3d";
import { clear, face, makeRenderer, slab, studio, type Stage } from "./kit";

/** What stands on the card, front and back. */
export type BadgeText = { name: string; role: [string, string]; place: string; phone: string; mail: string };
/** Where the card hangs: the middle of its place, in pixels from the middle of the canvas, and the size of that place. The canvas is larger, so the card can be pulled over the words. */
export type BadgeField = () => { x: number; wide: number; tall: number };
export type BadgeStage = Stage & {
  drop: () => void;
  flip: () => void;
  pick: (x: number, y: number) => boolean;
  grab: (x: number, y: number) => void;
  drag: (x: number, y: number) => void;
  let: () => void;
};

const FOV = 28,
  FAR = 5 / Math.tan((FOV / 2) * (Math.PI / 180)),
  W = 3.3,
  H = 4.7,
  N = 13,
  HANG = H / 2 + 0.42;
type Dot = { x: number; y: number; px: number; py: number };

function paint(text: BadgeText, me: HTMLImageElement, family: string) {
  const S = 1000,
    T = Math.round((S * H) / W);
  const sheet = (draw: (c: CanvasRenderingContext2D) => void) => {
    const el = document.createElement("canvas");
    el.width = S;
    el.height = T;
    draw(el.getContext("2d")!);
    const t = new THREE.CanvasTexture(el);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const sign = (c: CanvasRenderingContext2D, x: number, y: number, s: number, ink: string) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = ink;
    c.fill(new Path2D(letter));
    c.fillStyle = "#ff6b2c";
    c.fill(new Path2D(leaf));
    c.restore();
  };
  const front = sheet((c) => {
    c.fillStyle = "#f1ebe2";
    c.fillRect(0, 0, S, T);
    c.fillStyle = "#ff6b2c";
    c.fillRect(50, 210, 900, 790);
    c.save();
    c.beginPath();
    c.rect(50, 130, 900, 870);
    c.clip();
    const w = 900,
      h = (w * me.naturalHeight) / me.naturalWidth;
    c.drawImage(me, 50, 225, w, h);
    c.restore();
    sign(c, 50, 58, 1.25, "#1c2750");
    c.fillStyle = "#1c2750";
    c.textBaseline = "alphabetic";
    c.textAlign = "right";
    c.font = `700 48px ${family}`;
    c.fillText(text.place, 950, 135);
    c.textAlign = "left";
    c.font = `850 142px ${family}`;
    c.letterSpacing = "-6px";
    c.fillText(text.name, 44, 1160);
    c.letterSpacing = "-1px";
    c.font = `700 64px ${family}`;
    c.fillText(text.role[0], 50, 1262);
    c.fillText(text.role[1], 50, 1340);
  });
  const back = sheet((c) => {
    c.fillStyle = "#1c2750";
    c.fillRect(0, 0, S, T);
    sign(c, 215, 210, 5.7, "#f1ebe2");
    c.fillStyle = "#f1ebe2";
    c.textAlign = "center";
    c.font = `800 96px ${family}`;
    c.letterSpacing = "-3px";
    c.fillText("Open to new work", S / 2, 1010);
    c.letterSpacing = "0px";
    c.font = `600 50px ${family}`;
    c.fillText(text.phone, S / 2, 1130);
    c.font = `600 39px ${family}`;
    c.fillText(text.mail, S / 2, 1210);
  });
  return { front, back };
}

/** His card hangs from the top of the section on a strap in the colours of his sweater. It can be pulled, thrown and turned over. */
export async function badgeScene(
  canvas: HTMLCanvasElement,
  text: BadgeText,
  field: BadgeField,
): Promise<BadgeStage> {
  const renderer = makeRenderer(canvas, true),
    scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
  camera.position.z = FAR;
  await breathe();
  scene.environment = studio(renderer);
  scene.environmentIntensity = 1.05;
  const key = new THREE.DirectionalLight("#ffffff", 2.3);
  key.position.set(-3, 5, 9);
  scene.add(key);
  await breathe();
  await document.fonts.ready;
  const me = new Image();
  me.src = "/me/ahsan.webp";
  await me.decode();
  const { front, back } = paint(text, me, getComputedStyle(document.body).fontFamily);
  for (const t of [front, back]) {
    await breathe();
    renderer.initTexture(t);
  }
  await breathe();

  const hang = new THREE.Group(),
    card = new THREE.Group(),
    turn = new THREE.Group();
  const body = new THREE.Mesh(
    slab(W, H, 0.1, 0.24, 0.03),
    new THREE.MeshStandardMaterial({ color: "#e7dfd2", roughness: 0.4 }),
  );
  const print = (map: THREE.Texture) => {
    const m = new THREE.MeshPhysicalMaterial({
      map,
      roughness: 0.34,
      clearcoat: 0.6,
      clearcoatRoughness: 0.22,
    });
    // The card is small on the screen. Without this the graphics chip picks a copy of the print that is too soft to read.
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        "#include <map_fragment>",
        "diffuseColor *= texture2D( map, vMapUv, -1.0 );",
      );
    };
    return new THREE.Mesh(face(W - 0.03, H - 0.03, 0.22), m);
  };
  const a = print(front),
    b = print(back);
  body.position.z = -0.05;
  a.position.z = 0.062;
  b.position.z = -0.062;
  b.rotation.y = Math.PI;
  // The clip: a steel ring, and a tongue that holds the card.
  const steel = new THREE.MeshStandardMaterial({ color: "#c9ced8", roughness: 0.22, metalness: 0.85 }),
    loop = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 12, 36), steel),
    tongue = new THREE.Mesh(slab(0.34, 0.5, 0.17, 0.1, 0.02), steel);
  loop.position.y = H / 2 + 0.36;
  tongue.position.set(0, H / 2 + 0.02, -0.085);
  turn.add(body, a, b, loop, tongue);
  card.add(turn);
  hang.add(card);
  scene.add(hang);

  // The strap: a ribbon through the dots of the rope, printed with the checked line of the sweater.
  const cloth = document.createElement("canvas");
  cloth.width = 64;
  cloth.height = 128;
  const c = cloth.getContext("2d")!;
  c.fillStyle = "#1c2750";
  c.fillRect(0, 0, 64, 128);
  c.fillStyle = "#b04a1c";
  c.fillRect(20, 0, 24, 64);
  c.fillStyle = "#f1ebe2";
  c.fillRect(20, 64, 24, 64);
  const weave = new THREE.CanvasTexture(cloth);
  weave.colorSpace = THREE.SRGBColorSpace;
  weave.wrapT = THREE.RepeatWrapping;
  weave.anisotropy = 8;
  const M = 48,
    strap = new THREE.BufferGeometry(),
    pos = new Float32Array((M + 1) * 6),
    uv = new Float32Array((M + 1) * 4),
    idx: number[] = [];
  for (let i = 0; i < M; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  strap.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  strap.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  strap.setIndex(idx);
  const ribbon = new THREE.Mesh(strap, new THREE.MeshLambertMaterial({ map: weave, side: THREE.DoubleSide }));
  ribbon.frustumCulled = false;
  hang.add(ribbon);
  // Every part is drawn once on a tiny canvas, one after the other, so the first real frame has nothing left to load.
  renderer.setSize(64, 40, false);
  const all = [body, a, b, loop, tongue, ribbon];
  all.forEach((m) => {
    m.visible = false;
  });
  for (const m of all) {
    await breathe();
    m.visible = true;
    await renderer.compileAsync(m, camera, scene);
    await breathe();
    renderer.render(scene, camera);
  }

  // The rope is a row of dots, and the last dot is the heavy middle of the card.
  let top = 6,
    half = 4,
    high = 10,
    scale = 1,
    step = 0.4,
    dots: Dot[] = [],
    yaw = 0,
    spin = 0,
    turned = 0,
    fallen = false,
    off = 0,
    left = 0,
    time = 0,
    hold: { x: number; y: number } | null = null,
    aim = { x: 0, y: 0 };
  const line = new THREE.CatmullRomCurve3(Array.from({ length: N }, () => new THREE.Vector3())),
    p = new THREE.Vector3(),
    q = new THREE.Vector3(),
    ray = new THREE.Raycaster(),
    two = new THREE.Vector2();
  const lay = (up: number) => {
    dots = Array.from({ length: N + 1 }, (_, i) => {
      const y = i < N ? top - i * step : top - (N - 1) * step - HANG * scale,
        d = { x: i * 0.018, y: y + (i ? up : 0) };
      return { ...d, px: d.x, py: d.y };
    });
  };
  const world = (x: number, y: number) => ({ x: x * half - off, y: 5 - ((1 - y) / 2) * high });
  const sim = () => {
    const last = dots[N];
    dots.forEach((d, i) => {
      if (!i) return;
      const vx = (d.x - d.px) * 0.985,
        vy = (d.y - d.py) * 0.985;
      d.px = d.x;
      d.py = d.y;
      d.x += vx;
      d.y += vy - 0.0052;
    });
    for (let k = 0; k < 26; k++) {
      if (hold) {
        last.x += (aim.x - hold.x - last.x) * 0.5;
        last.y += (aim.y - hold.y - last.y) * 0.5;
      }
      for (let i = 0; i < N; i++) {
        const m = dots[i],
          n = dots[i + 1],
          want = i === N - 1 ? HANG * scale : step,
          dx = n.x - m.x,
          dy = n.y - m.y,
          d = Math.hypot(dx, dy) || 1e-6,
          gap = (d - want) / d;
        // The strap may be slack, but the card cannot leave its clip.
        if (gap < 0 && i < N - 1) continue;
        const wm = i === 0 ? 0 : 1,
          wn = i === N - 1 ? 0.12 : 1,
          sum = wm + wn;
        m.x += dx * gap * (wm / sum);
        m.y += dy * gap * (wm / sum);
        n.x -= dx * gap * (wn / sum);
        n.y -= dy * gap * (wn / sum);
      }
    }
  };
  return {
    size(w, h, dpr) {
      // Drawn finer than the screen, so the small words on the card stay sharp while it swings.
      renderer.setPixelRatio(Math.max(dpr, Math.min(2, dpr * 1.6)));
      renderer.setSize(w, h, false);
      // The place of the card is ten units high, whatever the size of the canvas around it.
      const place = field(),
        unit = 10 / place.tall;
      high = h * unit;
      half = (w * unit) / 2;
      camera.aspect = w / h;
      camera.fov = (Math.atan(high / 2 / FAR) * 360) / Math.PI;
      camera.position.y = 5 - high / 2;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      top = 5.3;
      off = place.x * unit;
      scale = Math.min(1.16, (place.wide * unit * 0.75) / W);
      const rest = -0.75;
      step = (top - rest - HANG * scale) / (N - 1);
      lay(fallen ? 0 : 9);
    },
    draw(dt) {
      time += dt;
      if (fallen) {
        left = Math.min(0.08, left + dt);
        for (; left > 1 / 120; left -= 1 / 120) sim();
      }
      const last = dots[N],
        ring = dots[N - 1],
        vx = last.x - last.px;
      const want = turned * Math.PI + Math.max(-0.9, Math.min(0.9, vx * 14)) + Math.sin(time * 0.8) * 0.13;
      spin += ((want - yaw) * 34 - spin * 5.2) * dt;
      yaw += spin * dt;
      card.position.set(last.x, last.y, 0);
      hang.position.x = off;
      card.rotation.z = Math.atan2(last.x - ring.x, ring.y - last.y);
      card.scale.setScalar(scale);
      turn.rotation.y = yaw;
      turn.rotation.x = Math.max(-0.4, Math.min(0.4, (last.y - last.py) * 5));
      line.points.forEach((v, i) => v.set(dots[i].x, dots[i].y, 0));
      for (let i = 0; i <= M; i++) {
        const t = i / M;
        line.getPoint(t, p);
        line.getTangent(t, q);
        // The strap twists with the card.
        const s = Math.sin(yaw * t ** 3),
          k = Math.cos(yaw * t ** 3),
          wide = 0.17 * scale;
        pos.set(
          [
            p.x - -q.y * wide * k,
            p.y - q.x * wide * k,
            -s * wide,
            p.x + -q.y * wide * k,
            p.y + q.x * wide * k,
            s * wide,
          ],
          i * 6,
        );
        uv.set([0, t * 9, 1, t * 9], i * 4);
      }
      strap.attributes.position.needsUpdate = strap.attributes.uv.needsUpdate = true;
      strap.computeVertexNormals();
      renderer.render(scene, camera);
    },
    drop() {
      if (!fallen) {
        fallen = true;
        lay(9);
        dots[N].px -= 0.012;
        spin = 6;
      }
    },
    flip() {
      turned += 1;
      spin += 3;
      dots[N].py -= 0.03;
    },
    pick(x, y) {
      ray.setFromCamera(two.set(x, y), camera);
      return ray.intersectObjects([a, b, body, tongue], false).length > 0;
    },
    grab(x, y) {
      aim = world(x, y);
      hold = { x: aim.x - dots[N].x, y: aim.y - dots[N].y };
    },
    drag(x, y) {
      aim = world(x, y);
    },
    let() {
      hold = null;
    },
    end() {
      [front, back, weave].forEach((t) => t.dispose());
      clear(scene, renderer);
    },
  };
}
