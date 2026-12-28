import * as THREE from "three";
import { breathe } from "@/ui/tiles3d";
import { clear, makeRenderer, type Stage } from "./kit";

/** `on` is how far the cloth is knitted, `move` is how far the page has scrolled over it, in screens. */
export type KnitInput = { on: number; move: number; nx: number; ny: number };

const FOV = 24,
  FAR = 5 / Math.tan((FOV / 2) * (Math.PI / 180)),
  DX = 0.46,
  DY = 0.33;

/** The sweater from his portrait as real cloth: thousands of knitted loops. It is knitted while the section comes in, moves with the scroll, and lifts under the pointer. */
export async function knitScene(canvas: HTMLCanvasElement, input: KnitInput): Promise<Stage> {
  const renderer = makeRenderer(canvas),
    scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(FOV, 1, 1, 60);
  renderer.toneMapping = THREE.NoToneMapping;
  scene.background = new THREE.Color("#e8dfd1");
  const u = {
    on: { value: 0 },
    move: { value: 0 },
    time: { value: 0 },
    hand: { value: new THREE.Vector3(0, 0, 0) },
    calm: { value: new THREE.Vector2(0, 1) },
    rows: { value: 40 },
  };
  // Half a loop: a fat thread that leans. Two of them make the V of a knitted stitch.
  const loop = new THREE.SphereGeometry(1, 9, 7);
  loop.scale(0.118, 0.27, 0.12);
  const paint = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `attribute vec3 at; uniform float on, move, time, rows; uniform vec3 hand; uniform vec2 calm; varying vec3 n; varying vec3 c; varying float up; varying float quiet;
      vec3 rgb(float r, float g, float b){ return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }
      void main(){
        // The cloth is endless: a row that leaves at the top comes back at the bottom, with the next row of the pattern.
        float shift = move / ${DY.toFixed(2)}, slot = at.y - fract(shift) * -1.0, row = at.y - floor(shift);
        float x = at.x * ${DX.toFixed(2)}, y = (slot - rows * 0.5) * ${DY.toFixed(2)};
        float d = distance(vec2(x, y), hand.xy), lift = exp(-d * d * 0.55) * hand.z;
        float wave = sin(x * 0.55 + time * 0.5) * 0.2 + sin(y * 0.8 - time * 0.42 + x * 0.3) * 0.17;
        // The rows are knitted one after the other from the top.
        float born = clamp(on * (rows + 9.0) - (rows - slot) - at.x * 0.03, 0.0, 1.0); born = born * born * (3.0 - 2.0 * born);
        float a = at.z * (0.5 - lift * 0.12), ca = cos(a), sa = sin(a);
        vec3 p = position * (0.2 + 0.8 * born) * step(0.001, born), q = normalize(normal / vec3(0.118, 0.27, 0.12));
        p.xy = mat2(ca, sa, -sa, ca) * p.xy; q.xy = mat2(ca, sa, -sa, ca) * q.xy;
        p += vec3(x + at.z * 0.108, y, wave + lift * 1.15 + (1.0 - born) * 1.6);
        n = normalize(q + vec3(-cos(x * 0.55 + time * 0.5) * 0.11, -cos(y * 0.8 - time * 0.42 + x * 0.3) * 0.14, 0.0)); up = lift;
        // The pattern of the sweater. Under the words it is only a shade of the cream.
        float k = mod(row, 34.0), check = step(0.5, fract((at.x + 200.0) / 4.0));
        vec3 cream = rgb(246.0, 240.0, 230.0), rust = rgb(190.0, 78.0, 34.0), navy = rgb(32.0, 44.0, 92.0);
        c = cream;
        if (k < 9.0) c = rust; else if (k > 10.5 && k < 11.5 || k > 14.5 && k < 15.5) c = navy; else if (k > 11.5 && k < 14.5) c = mix(rust, navy, check);
        quiet = 1.0 - smoothstep(calm.x - 1.6, calm.x + 1.6, x);
        c = mix(cream, c, mix(1.0, calm.y, quiet));
        c = mix(c, rgb(255.0, 118.0, 52.0), lift * 0.55);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `varying vec3 n; varying vec3 c; varying float up; varying float quiet;
      void main(){
        vec3 m = normalize(n); float l = max(0.0, dot(m, normalize(vec3(-0.45, 0.75, 0.62)))), edge = smoothstep(0.0, 0.75, m.z);
        // Behind the words the loops have hardly any shade, so the text is read on the cloth itself.
        float shade = (0.66 + 0.42 * l) * mix(0.82, 1.0, edge);
        gl_FragColor = vec4(c * mix(shade, 0.97, quiet * (0.74 - up * 0.5)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  await breathe();
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = loop.index;
  geo.setAttribute("position", loop.attributes.position);
  geo.setAttribute("normal", loop.attributes.normal);
  const cloth = new THREE.Mesh(geo, paint);
  cloth.frustumCulled = false;
  scene.add(cloth);
  const ray = new THREE.Raycaster(),
    wall = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
    spot = new THREE.Vector3(),
    two = new THREE.Vector2();
  let lx = 0,
    ly = 0,
    on = 0;
  return {
    size(w, h, dpr) {
      // Soft cloth needs no extra sharpness, and the card in front of it needs the time.
      renderer.setPixelRatio(Math.min(dpr, w < 760 ? 1.4 : 1));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const half = 5 * camera.aspect,
        wide = w > 759 && w > h,
        cols = Math.ceil((half * 2.3) / DX),
        rows = Math.ceil(11.8 / DY),
        list = new Float32Array(cols * rows * 6);
      for (let j = 0, o = 0; j < rows; j++)
        for (let i = 0; i < cols; i++)
          for (const s of [-1, 1]) {
            list[o++] = i - (cols - 1) / 2;
            list[o++] = j;
            list[o++] = s;
          }
      geo.setAttribute("at", new THREE.InstancedBufferAttribute(list, 3));
      geo.instanceCount = cols * rows * 2;
      u.rows.value = rows;
      // Left of this line the words stand, so the pattern stays quiet there.
      u.calm.value.set(wide ? half * 0.2 : 99, wide ? 0.07 : 0.1);
    },
    draw(dt, time) {
      const k = Math.min(1, dt * 6 || 1);
      ray.setFromCamera(two.set(input.nx, input.ny), camera);
      ray.ray.intersectPlane(wall, spot);
      lx += (spot.x - lx) * k;
      ly += (spot.y - ly) * k;
      on += (input.on - on) * k;
      u.hand.value.set(lx, ly, u.hand.value.z + ((input.nx || input.ny ? 1 : 0) - u.hand.value.z) * k);
      u.on.value = on;
      u.move.value = input.move * 10 * 0.55;
      u.time.value = time;
      camera.position.set(input.nx * 0.5, input.ny * 0.3, FAR);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    },
    end() {
      loop.dispose();
      clear(scene, renderer);
    },
  };
}
