import * as THREE from "three";
import { clear, makeRenderer, picture, type Stage } from "./kit";

/** `enter` runs from 0 (looking at the ring) to 1 (standing inside it). `at` is the project in front, with its fraction. `over` is the screen under the pointer. */
export type RingInput = {
  enter: number;
  at: number;
  spin: number;
  nx: number;
  ny: number;
  rise: number;
  over: number;
};
export type RingStage = Stage & { pick: (x: number, y: number) => number };

const R = 6,
  FOV = 30;
const mix = THREE.MathUtils.lerp,
  soft = (t: number) => {
    const x = Math.min(1, Math.max(0, t));
    return x * x * x * (x * (x * 6 - 15) + 10);
  };

export async function ringScene(
  canvas: HTMLCanvasElement,
  input: RingInput,
  shots: string[],
): Promise<RingStage> {
  const renderer = makeRenderer(canvas, true),
    scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  const pics = await Promise.all(shots.map((s) => picture(s, renderer)));
  const n = shots.length,
    STEP = (Math.PI * 2) / n,
    arc = STEP * 0.955,
    tall = (R * arc) / 1.6;

  // Every screen is bent like a real curved display. It ripples when the ring turns fast.
  const uniforms = { speed: { value: 0 }, inside: { value: 0 }, time: { value: 0 } };
  const make = (map: THREE.Texture, inner: boolean, mirror = false) =>
    new THREE.ShaderMaterial({
      side: inner ? THREE.BackSide : THREE.FrontSide,
      uniforms: { map: { value: map }, dim: { value: 1 }, hot: { value: 0 }, ...uniforms },
      vertexShader: `varying vec2 v; varying float z; uniform float speed, time;
      void main(){
        v = ${inner ? "vec2(1.0 - uv.x, uv.y)" : "uv"};
        vec3 p = position;
        p.y += sin(uv.x * 5.5 + time * 3.0) * speed * 0.16 * (0.4 + uv.y);
        p.xz *= 1.0 + sin(uv.y * 3.1416) * speed * 0.05;
        vec4 e = modelViewMatrix * vec4(p, 1.0); z = -e.z; gl_Position = projectionMatrix * e;
      }`,
      fragmentShader: `varying vec2 v; varying float z; uniform sampler2D map; uniform float dim, speed, inside, hot;
      void main(){
        // Rounded corners.
        vec2 q = abs(v - 0.5) * vec2(1.6, 1.0) - vec2(0.8, 0.5) + 0.035; float d = length(max(q, 0.0)) - 0.035, a = 1.0 - smoothstep(-fwidth(d), 0.0, d);
        if (a < 0.02) discard;
        float s = clamp(speed, -1.0, 1.0) * 0.012;
        vec3 c = vec3(texture2D(map, v + vec2(s, 0.0)).r, texture2D(map, v).g, texture2D(map, v - vec2(s, 0.0)).b);
        // The screen under the pointer gets a lit edge.
        c = mix(c, vec3(1.0, 0.147, 0.025), hot * smoothstep(-0.016, -0.009, d));
        c *= dim${inner ? " * mix(0.42, 1.0, inside)" : ""};
        gl_FragColor = vec4(c, a${inner ? "" : " * (1.0 - smoothstep(0.45, 0.8, inside))"}${mirror ? " * 0.3 * pow(1.0 - v.y, 1.8) * (1.0 - inside)" : ""});
        #include <colorspace_fragment>
      }`,
      transparent: true,
    });
  const outer = new THREE.CylinderGeometry(R, R, tall, 48, 1, true, -arc / 2, arc);
  const ring = new THREE.Group(),
    tilt = new THREE.Group();
  const panels = pics.map((map, i) => {
    const g = new THREE.Group(),
      a = new THREE.Mesh(outer, make(map, false)),
      b = new THREE.Mesh(outer, make(map, true));
    // From inside, the next project comes from the right, so the ring is filled the other way round.
    g.rotation.y = Math.PI - i * STEP;
    b.renderOrder = 0;
    a.renderOrder = 1;
    g.add(a, b);
    // The floor under the ring is polished, so every screen has a faint reflection.
    const c = new THREE.Mesh(outer, make(map, false, true));
    c.scale.y = -1;
    c.position.y = -tall - 0.42;
    c.renderOrder = 1;
    g.add(c);
    ring.add(g);
    return { g, a, b, c, hot: 0 };
  });
  // One closed band that is never drawn. It only answers where the pointer is.
  const touch = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, tall, 64, 1, true),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
  );
  touch.visible = false;
  ring.add(touch);
  tilt.add(ring);
  scene.add(tilt);

  // A thin glowing rail under the ring, and dust that shows the depth.
  const rail = new THREE.Mesh(
    new THREE.TorusGeometry(R + 0.02, 0.018, 6, 200),
    new THREE.MeshBasicMaterial({ color: "#ff6b2c", toneMapped: false, transparent: true }),
  );
  rail.rotation.x = Math.PI / 2;
  rail.position.y = -tall / 2 - 0.16;
  const rail2 = rail.clone();
  rail2.position.y = tall / 2 + 0.16;
  tilt.add(rail, rail2);

  const ray = new THREE.Raycaster(),
    eye = new THREE.Vector3(),
    look = new THREE.Vector3();
  let turn = 0,
    speed = 0,
    enter = 0,
    nx = 0,
    ny = 0,
    time = 0,
    tallScreen = false,
    aspect = 1;
  return {
    size(w, h, dpr) {
      aspect = w / h;
      tallScreen = aspect < 0.95;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    },
    draw(dt) {
      time += dt;
      const k = Math.min(1, dt * 7);
      enter += (input.enter - enter) * k;
      nx += (input.nx - nx) * Math.min(1, dt * 4);
      ny += (input.ny - ny) * Math.min(1, dt * 4);
      const e = soft(enter),
        before = turn;
      // Outside the ring turns by itself and by hand. Inside, scrolling decides which screen is in front.
      input.spin += dt * 0.16 * (1 - e);
      const inside = input.at * STEP,
        free = input.spin,
        near = inside + Math.round((free - inside) / (Math.PI * 2)) * Math.PI * 2;
      const goal = mix(free, near, soft(enter * 1.35));
      if (enter > 0.98) {
        input.spin = near;
        turn += (goal - turn) * Math.min(1, dt * 9);
      } else turn = goal;
      if (!dt) turn = goal;
      ring.rotation.y = turn;
      const now = dt ? (turn - before) / dt : 0;
      speed += (Math.max(-1.4, Math.min(1.4, now * 0.42)) - speed) * Math.min(1, dt * 8);
      uniforms.speed.value = speed;
      uniforms.inside.value = e;
      uniforms.time.value = time;

      const rise = 1 - soft(input.rise);
      tilt.rotation.set(
        mix(0.02, 0, e) + ny * 0.1 * (1 - e) + rise * 0.5,
        0,
        mix(-0.13, 0, e) + nx * -0.05 * (1 - e),
      );
      // The way in: over the front rim, then down to the middle of the room.
      const fit = Math.tan((FOV / 2) * (Math.PI / 180)),
        far = Math.max(tallScreen ? 1.2 : 1.42, 1) * (R / (fit * aspect)) * (tallScreen ? 0.88 : 1.13);
      const stand = tallScreen
        ? (R * arc * 0.54) / (fit * aspect) - R
        : Math.max((tall * 0.5) / (fit * 0.575), (R * arc * 0.5) / (fit * aspect * 0.6)) - R;
      eye.set(
        nx * 0.7 * (1 - e * 0.6),
        mix(far * 0.2, tallScreen ? -tall * 0.62 : -tall * 0.335, e) +
          Math.sin(e * Math.PI) * 4.4 -
          ny * 0.35,
        mix(far, stand, e),
      );
      look.set(
        nx * 0.3 * e,
        mix(tallScreen ? 0.4 : -0.14, tallScreen ? -tall * 0.62 : -tall * 0.335, e),
        mix(0, -R, e),
      );
      // Seen from outside, the ring stands between the heading and the line of steps.
      const low = (tallScreen ? 0.1 : 0.02) * (1 - e);
      eye.y += low;
      look.y += low;
      camera.position.copy(eye);
      camera.lookAt(look);
      const mark = ((Math.round(input.at) % n) + n) % n;
      panels.forEach((p, i) => {
        const d = Math.min(Math.abs(input.at - i), n - Math.abs(input.at - i));
        p.b.material.uniforms.dim.value = mix(1, i === mark ? 1 : 0.42, e) * (1 - 0.35 * Math.min(1, d) * e);
        p.a.material.uniforms.dim.value = 1 - e * 0.5;
      });
      const over = enter < 0.4 ? input.over : -1;
      panels.forEach((p, i) => {
        p.hot += ((over === i ? 1 : 0) - p.hot) * Math.min(1, dt * 9);
        const lit = p.hot,
          m = p.a.material.uniforms;
        m.hot.value = lit;
        m.dim.value *= over >= 0 ? 0.72 + 0.36 * lit : 1;
        p.g.scale.set(1 + lit * 0.07, 1 + lit * 0.045, 1 + lit * 0.07);
        p.c.material.uniforms.dim.value = m.dim.value;
        p.a.visible = e < 0.81;
        p.c.visible = e < 0.5 && !tallScreen;
      });
      (rail.material as THREE.MeshBasicMaterial).opacity = tallScreen ? 1 - soft(e * 1.3) : 1;
      (rail.material as THREE.MeshBasicMaterial).color.setRGB(1 - 0.7 * e, 0.147 * (1 - 0.7 * e), 0.025);
      renderer.render(scene, camera);
    },
    pick(x, y) {
      ray.setFromCamera(new THREE.Vector2(x, y), camera);
      const hit = ray.intersectObject(touch)[0];
      if (!hit) return -1;
      // A click in the thin gap between two screens counts for the nearest one.
      const p = ring.worldToLocal(hit.point.clone());
      return ((Math.round((Math.PI - Math.atan2(p.x, p.z)) / STEP) % n) + n) % n;
    },
    end() {
      pics.forEach((t) => t.dispose());
      clear(scene, renderer);
    },
  };
}
