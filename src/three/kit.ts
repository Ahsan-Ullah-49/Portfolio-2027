import * as THREE from "three";
import { gsap } from "@/lib/motion";

/** What a 3D scene gives to the page that shows it. */
export type Stage = {
  size: (w: number, h: number, dpr: number) => void;
  draw: (dt: number, time: number) => void;
  end: () => void;
};

/** Runs a scene while it is on screen (`data-rest` on the canvas stops it while something covers it), and lowers the resolution when the computer cannot keep up, but never below one dot for each dot of the screen: that would look blurred. */
export function mount(
  canvas: HTMLCanvasElement,
  make: () => Promise<Stage>,
  ready?: () => void,
  margin = "20% 0px",
  wait?: () => Promise<unknown>,
) {
  let stage: Stage | null = null,
    gone = false,
    seen = false,
    started = false,
    last = 0,
    W = 0,
    H = 0,
    k = Math.min(devicePixelRatio, innerWidth < 760 ? 1.75 : 1.5),
    slow = 0,
    n = 0;
  const size = () => {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (stage && W && H) {
      stage.size(W, H, k);
      stage.draw(0, last);
    }
  };
  const tick = (time: number) => {
    const real = time - last,
      dt = Math.min(0.05, real || 0.016);
    last = time;
    if (!seen || !stage || document.hidden || canvas.dataset.rest) return;
    stage.draw(dt, time);
    n++;
    if (real > 0.024 && real < 0.3) slow++;
    if (n === 90) {
      if (slow > 40 && k > 1) {
        k = Math.max(1, k * 0.8);
        size();
      }
      n = slow = 0;
    }
  };
  const start = async () => {
    if (started) return;
    started = true;
    await wait?.();
    if (gone) return;
    const s = await make();
    if (gone) return s.end();
    stage = s;
    sizes.observe(canvas);
    size();
    gsap.ticker.add(tick);
    ready?.();
  };
  const sizes = new ResizeObserver(size);
  // It is built a little before it is needed, and drawn only while it can be seen.
  const watch = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) void start();
    },
    { rootMargin: margin },
  );
  const view = new IntersectionObserver(
    ([e]) => {
      seen = e.isIntersecting;
    },
    { rootMargin: "4% 0px" },
  );
  watch.observe(canvas);
  view.observe(canvas);
  return () => {
    gone = true;
    watch.disconnect();
    view.disconnect();
    sizes.disconnect();
    gsap.ticker.remove(tick);
    stage?.end();
  };
}

export function makeRenderer(canvas: HTMLCanvasElement, alpha = false) {
  const r = new THREE.WebGLRenderer({ canvas, alpha, antialias: true, powerPreference: "high-performance" });
  r.toneMapping = THREE.ACESFilmicToneMapping;
  return r;
}

/** Soft boxes of a photo studio. Their reflections draw the long highlights on every edge. */
export function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#11131c");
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
  panel("#ffffff", 8, 5, 2, [-1.5, 6, 4]);
  panel("#ffe3cc", 4.5, 1.4, 6, [-6, 1, 3]);
  panel("#ff7a35", 8, 1.6, 6, [6, -0.5, 0.5]);
  panel("#7f97d8", 2.2, 6, 1.6, [0, -6, 3]);
  const maker = new THREE.PMREMGenerator(renderer),
    map = maker.fromScene(room, 0.03).texture;
  maker.dispose();
  return map;
}

const loader = new THREE.TextureLoader();
async function unpack(src: string): Promise<THREE.Texture> {
  const file = await fetch(src);
  if (!file.ok) throw new Error(src);
  const t = new THREE.Texture(
    await createImageBitmap(await file.blob(), {
      imageOrientation: "flipY",
      premultiplyAlpha: "none",
      colorSpaceConversion: "none",
    }),
  );
  t.flipY = false;
  t.needsUpdate = true;
  return t;
}
export async function picture(src: string, renderer: THREE.WebGLRenderer) {
  // The browser unpacks the picture beside the page, so a scene that loads does not hold up the scroll. Old browsers take the plain way.
  const t = await unpack(src).catch(() => loader.loadAsync(src));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  renderer.initTexture(t);
  return t;
}

/** Frees everything a scene holds on the graphics chip. */
export function clear(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const m of [o.material].flat() as (THREE.Material & { map?: THREE.Texture | null })[]) {
      m.map?.dispose();
      m.dispose();
    }
  });
  scene.environment?.dispose();
  renderer.dispose();
}

export function roundRect(w: number, h: number, r: number) {
  const s = new THREE.Shape(),
    x = -w / 2,
    y = -h / 2;
  s.moveTo(x + r, y)
    .lineTo(x + w - r, y)
    .absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
    .lineTo(x + w, y + h - r)
    .absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h)
    .absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
    .lineTo(x, y + r)
    .absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
export function slab(w: number, h: number, d: number, r: number, b: number) {
  const g = new THREE.ExtrudeGeometry(roundRect(w - b * 2, h - b * 2, Math.max(0.01, r - b)), {
    depth: d - b * 2,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 4,
    curveSegments: 10,
  });
  g.translate(0, 0, b);
  return g;
}
/** A flat rounded face whose picture fills it exactly. */
export function face(w: number, h: number, r: number) {
  const g = new THREE.ShapeGeometry(roundRect(w, h, r), 10),
    at = g.getAttribute("position"),
    uv = g.getAttribute("uv");
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / w + 0.5, at.getY(i) / h + 0.5);
  return g;
}

/** Two pictures and the way from one to the other: the new one is wiped in while both slide a little. */
export function screenMaterial(a: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { a: { value: a }, b: { value: a }, t: { value: 0 }, power: { value: 1 } },
    vertexShader:
      "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 v; uniform sampler2D a, b; uniform float t, power;
      void main(){
        float edge = 1.0 - t * 1.15 + 0.12 * (v.x - 0.5) * sin(t * 3.1416), on = step(edge, v.y);
        vec3 c = mix(texture2D(a, v + vec2(0.0, t * 0.22)).rgb * (1.0 - t * 0.6), texture2D(b, v - vec2(0.0, (1.0 - t) * 0.22)).rgb, on * step(0.001, t));
        gl_FragColor = vec4(c * power, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
