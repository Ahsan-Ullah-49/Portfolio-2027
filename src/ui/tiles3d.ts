import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import data from "@/data/tiles.json";

/** One tile in pixels of its section. `a` turns it like a clock hand, `rx` and `ry` tilt it in depth. */
export type Pose = {
  id: string;
  x: number;
  y: number;
  z: number;
  size: number;
  a: number;
  rx: number;
  ry: number;
  show: number;
};
export type Painter = {
  size: (w: number, h: number, dpr: number) => void;
  draw: (poses: Pose[]) => void;
  end: () => void;
};

const R = 0.23;
let block: THREE.BufferGeometry | null = null;
function blockShape() {
  if (block) return block;
  const s = new THREE.Shape(),
    h = 0.43,
    r = R;
  s.moveTo(-h + r, -h)
    .lineTo(h - r, -h)
    .bezierCurveTo(h - r * 0.3, -h, h, -h + r * 0.3, h, -h + r)
    .lineTo(h, h - r)
    .bezierCurveTo(h, h - r * 0.3, h - r * 0.3, h, h - r, h)
    .lineTo(-h + r, h)
    .bezierCurveTo(-h + r * 0.3, h, -h, h - r * 0.3, -h, h - r)
    .lineTo(-h, -h + r)
    .bezierCurveTo(-h, -h + r * 0.3, -h + r * 0.3, -h, -h + r, -h);
  block = new THREE.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 6,
    curveSegments: 14,
  });
  block.translate(0, 0, -0.08);
  return block;
}

/** The logo, raised out of the face of the block. A logo with two colours is split by its outlines. */
function mark(path: string, colours: number) {
  const shapes = new SVGLoader()
    .parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`)
    .paths.flatMap((p) => p.toShapes());
  const groups: THREE.Shape[][] = Array.from({ length: colours }, () => []);
  shapes.forEach((s, i) => groups[colours > 1 ? Math.min(colours - 1, i) : 0].push(s));
  // A low, wide logo gets more width, so all of them carry the same weight.
  const ys = shapes.flatMap((s) => s.getPoints(4).map((q) => q.y)),
    k = (Math.max(...ys) - Math.min(...ys) < 15 ? 0.7 : 0.58) / 24;
  return groups
    .filter((g) => g.length)
    .map((g) => {
      const geo = mergeGeometries(
        g.map(
          (s) =>
            new THREE.ExtrudeGeometry(s, {
              depth: 1.1,
              bevelEnabled: true,
              bevelThickness: 0.28,
              bevelSize: 0.12,
              bevelOffset: -0.1,
              bevelSegments: 2,
              curveSegments: 8,
            }),
        ),
      );
      geo.translate(-12, -12, 0);
      geo.scale(k, -k, k);
      // Turning the picture upright also turns the triangles inside out, so they are flipped back.
      const at = geo.getAttribute("position"),
        nor = geo.getAttribute("normal");
      for (let i = 0; i < at.count; i += 3)
        for (const b of [at, nor]) {
          const x = b.getX(i + 1),
            y = b.getY(i + 1),
            z = b.getZ(i + 1);
          b.setXYZ(i + 1, b.getX(i + 2), b.getY(i + 2), b.getZ(i + 2));
          b.setXYZ(i + 2, x, y, z);
        }
      geo.translate(0, 0, 0.142);
      return geo;
    });
}

/** Soft boxes of a photo studio: they give the plastic its long clean highlights. */
function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#1a1d29");
  const panel = (color: string, power: number, w: number, h: number, at: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(power),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel("#ffffff", 9, 5, 2.2, [-1.5, 6, 4]);
  panel("#ffe3cc", 5, 1.4, 6, [-6, 1, 3]);
  panel("#ff8a4a", 7, 1.6, 6, [6, -0.5, 0.5]);
  panel("#8fa4d8", 2.4, 6, 1.6, [0, -6, 3]);
  const maker = new THREE.PMREMGenerator(renderer),
    map = maker.fromScene(room, 0.03).texture;
  maker.dispose();
  return map;
}

function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.filter = "blur(11px)";
  g.fillStyle = "#000";
  g.beginPath();
  g.roundRect(30, 30, 68, 68, 16);
  g.fill();
  return new THREE.CanvasTexture(c);
}

/** One tool as a real 3D block, about one unit wide. `light` leaves out the second layer of gloss, for scenes with many blocks. */
export function tileBlock(id: string, light = false) {
  const t = data.find((d) => d.id === id)!,
    group = new THREE.Group();
  if (light) {
    group.add(
      new THREE.Mesh(
        blockShape(),
        new THREE.MeshStandardMaterial({ color: t.ground, roughness: 0.3, envMapIntensity: 1.1 }),
      ),
    );
    mark(t.path, t.marks.length).forEach((g, i) =>
      group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: t.marks[i], roughness: 0.32 }))),
    );
    return group;
  }
  group.add(
    new THREE.Mesh(
      blockShape(),
      new THREE.MeshPhysicalMaterial({
        color: t.ground,
        roughness: 0.42,
        clearcoat: 1,
        clearcoatRoughness: 0.16,
        envMapIntensity: 0.85,
      }),
    ),
  );
  mark(t.path, t.marks.length).forEach((g, i) =>
    group.add(
      new THREE.Mesh(
        g,
        new THREE.MeshPhysicalMaterial({
          color: t.marks[i],
          roughness: 0.32,
          clearcoat: 0.6,
          clearcoatRoughness: 0.2,
          envMapIntensity: 0.9,
        }),
      ),
    ),
  );
  return group;
}

/** Lets the page draw a frame between two heavy steps, so scrolling never stops. */
export const breathe = () => new Promise<void>((go) => requestAnimationFrame(() => setTimeout(go)));

export async function makeTiles(
  canvas: HTMLCanvasElement,
  options: { shadow: number; ids: string[] },
): Promise<Painter & { renderer: THREE.WebGLRenderer }> {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(24, 1, 10, 9000);
  await breathe();
  scene.environment = studio(renderer);
  await breathe();
  const key = new THREE.DirectionalLight("#fff4ea", 1.5);
  key.position.set(-0.5, 1, 1.2);
  scene.add(key);

  const dark = shadowTexture(),
    flat = new THREE.PlaneGeometry(1.9, 1.9);
  const made = new Map<
    string,
    { group: THREE.Group; shade: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> }
  >();
  for (const id of options.ids) {
    const group = tileBlock(id);
    const shade = new THREE.Mesh(
      flat,
      new THREE.MeshBasicMaterial({
        map: dark,
        transparent: true,
        opacity: options.shadow,
        depthWrite: false,
      }),
    );
    shade.renderOrder = -1;
    scene.add(group);
    if (options.shadow) scene.add(shade);
    made.set(id, { group, shade });
    await breathe();
  }

  await renderer.compileAsync(scene, camera);

  let W = 1,
    H = 1;
  return {
    renderer,
    size(w, h, dpr) {
      W = w;
      H = h;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // At depth zero one unit is one pixel, so the tiles can be placed like page elements.
      camera.position.z = h / 2 / Math.tan((camera.fov * Math.PI) / 360);
      camera.far = camera.position.z + 2000;
      camera.updateProjectionMatrix();
    },
    draw(poses) {
      for (const p of poses) {
        const m = made.get(p.id);
        if (!m) continue;
        m.group.visible = m.shade.visible = p.show > 0.002;
        const s = p.size * p.show;
        m.group.position.set(p.x - W / 2, H / 2 - p.y, p.z);
        m.group.rotation.set(p.rx, p.ry, -p.a, "XYZ");
        m.group.scale.setScalar(Math.max(0.001, s));
        m.shade.position.set(p.x - W / 2 + s * 0.1, H / 2 - p.y - s * 0.13, -s * 0.6);
        m.shade.rotation.z = -p.a;
        m.shade.scale.setScalar(Math.max(0.001, s));
      }
      renderer.render(scene, camera);
    },
    end() {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          if (o.geometry !== block) o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      scene.environment?.dispose();
      dark.dispose();
      renderer.dispose();
    },
  };
}
