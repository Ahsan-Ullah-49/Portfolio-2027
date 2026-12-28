import Matter from "matter-js";
import * as THREE from "three";
import { breathe } from "@/ui/tiles3d";
import { makeRenderer, type Stage } from "./kit";
import { letters } from "./letters";

/**
 * What the page tells the scene. `x` and `y` are the pointer in pixels of the canvas and `on` says that it is there, `end` is how far the
 * visitor has pulled on after the end, `floor` is the height of the last line. `glass` is the pane: left, top, width, height and corner in
 * pixels of the canvas, and `text` is the lower edge of the words on it.
 */
export type FootInput = {
  x: number;
  y: number;
  on: boolean;
  end: number;
  floor: number;
  glass: [number, number, number, number, number];
  text: number;
};
export type FootStage = Stage & {
  /** The letters fall and land as his name. */ drop: () => void;
  /** Takes them away again, so that they can fall the next time. */ reset: () => void;
  /** The pointer goes through the letters and pushes them. */ push: (
    x: number,
    y: number,
    vx: number,
    vy: number,
  ) => void;
  /** A click: the letter under it jumps. */ hop: (x: number, y: number) => void;
  over: (x: number, y: number) => boolean;
};

const { Bodies, Body, Composite, Engine, Query, Sleeping } = Matter;
/** `S` is the height of a letter in the physics, `GAP` and `SPACE` are measured in letters. */
const FOV = 20,
  TAN = Math.tan((FOV / 2) * (Math.PI / 180)),
  DIST = 10 / TAN,
  S = 162,
  GAP = 0.055,
  SPACE = 0.27;
/** Broad strips of woven colour that flow slowly. `soft` lets the strips run into each other, as behind thick glass. */
const cloth = `
  uniform float time, ratio, pull; uniform vec2 hand;
  vec3 paint(float k){ k = mod(k, 6.0); return k < 1.0 ? vec3(.075,.12,.30) : k < 2.0 ? vec3(1.0,.36,.09) : k < 3.0 ? vec3(.95,.90,.82) : k < 4.0 ? vec3(.12,.30,.78) : k < 5.0 ? vec3(.55,.16,.03) : vec3(.98,.66,.12); }
  vec3 cloth(vec2 uv, float soft){
    vec2 q = vec2(uv.x * ratio, uv.y); float d = distance(q, vec2(hand.x * ratio, hand.y));
    float s = q.x * .62 + q.y * 1.15 + .20 * sin(q.x * 1.9 + time * .22) + .10 * sin(q.x * 3.3 - q.y * 2.6 - time * .17) + .13 * exp(-d * d * 9.0) + pull * .5;
    s = s * 2.7 + time * .06;
    float f = fract(s), w = mix(min(fwidth(s) * 1.2, .3), .92, soft), k = floor(s);
    vec3 c = mix(paint(k), paint(k + 1.0), smoothstep(1.0 - w, 1.0, f));
    return c * mix(.62 + .46 * smoothstep(0.0, .55, f) - .16 * smoothstep(.72, 1.0, f), .96, soft);
  }`;

/** The ground of the last page, the pane of liquid glass on it, and his name as glass letters that fall, lean and tip over. */
export async function footScene(
  canvas: HTMLCanvasElement,
  input: FootInput,
  moved: (down: boolean) => void,
): Promise<FootStage> {
  const renderer = makeRenderer(canvas),
    scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200);
  renderer.toneMapping = THREE.NoToneMapping;
  const shared = {
    time: { value: 0 },
    ratio: { value: 1 },
    pull: { value: 0 },
    hand: { value: new THREE.Vector2(0.5, 0.5) },
    size: { value: new THREE.Vector2(1, 1) },
  };
  const pane = {
    box: { value: new THREE.Vector4() },
    bow: { value: 1 },
    px: { value: 1 },
    text: { value: 0.5 },
  };
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { ...shared, ...pane },
      depthTest: false,
      depthWrite: false,
      vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `varying vec2 v; uniform vec2 size; uniform vec4 box; uniform float bow, px, text; ${cloth}
      void main(){
        vec2 at = v * size, half_ = box.zw * .5, mid = box.xy + half_, p = at - mid, q = abs(p) - half_ + bow;
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - bow;
        // How thick the rim is at this place: 1 on the edge of the pane, 0 in its flat middle.
        float rim = clamp(1.0 + d / (46.0 * px), 0.0, 1.0), lens = rim * rim * (3.0 - 2.0 * rim);
        vec2 way = q.x > 0.0 && q.y > 0.0 ? normalize(q) * sign(p) : (q.x > q.y ? vec2(sign(p.x), 0.0) : vec2(0.0, sign(p.y)));
        float in_ = 1.0 - smoothstep(-1.0, 1.0, d);
        // The rim bends the strips like the edge of a drop, and splits their colours a little.
        vec2 bend = way * lens * lens * 120.0 * px / size, uv = mix(v, mid / size, .05);
        float words = smoothstep(text - .10, text + .02, v.y), soft = mix(.03, .42, words) * (1.0 - smoothstep(.0, .75, rim));
        vec3 g = vec3(cloth(uv - bend * .95, soft).r, cloth(uv - bend, soft).g, cloth(uv - bend * 1.06, soft).b);
        // Under the words the glass is milky, so they are easy to read. Further down it gets clear.
        float milk = mix(.07, .66, words) * (1.0 - lens * .5);
        g = mix(g, vec3(1.0, .965, .91), milk);
        float lit = dot(way, normalize(vec2(-.55, .83)));
        g += lens * lens * (.30 * max(lit, 0.0) + .13 * max(-lit, 0.0)) + smoothstep(3.2 * px, .6 * px, -d) * (.34 + .5 * max(lit, 0.0) + .28 * max(-lit, 0.0));
        g -= smoothstep(.45, .8, rim) * (1.0 - smoothstep(.8, 1.0, rim)) * .07;
        vec2 h = (v - hand) * vec2(ratio, 1.0); g += exp(-dot(h, h) * 22.0) * .09;
        vec3 out_ = cloth(v, 0.0) * mix(.6, 1.0, smoothstep(0.0, 54.0 * px, d + 10.0 * px * p.y / half_.y));
        gl_FragColor = vec4(mix(out_, g, in_), 1.0);
      }`,
    }),
  );
  ground.frustumCulled = false;
  ground.renderOrder = -1;
  scene.add(ground);
  const glass = (tint: string, much: number) =>
    new THREE.ShaderMaterial({
      uniforms: {
        ...shared,
        tint: { value: new THREE.Color().setStyle(tint, THREE.LinearSRGBColorSpace) },
        much: { value: much },
      },
      vertexShader: `varying vec3 n, eye, own; varying vec2 low; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); eye = normalize(-p.xyz); n = normalMatrix * normal; own = position; vec4 m = projectionMatrix * modelViewMatrix * vec4(0.0, .5, 0.0, 1.0); low = m.xy / m.w * .5 + .5; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec3 n, eye, own; varying vec2 low; uniform vec2 size; uniform vec3 tint; uniform float much; ${cloth}
      void main(){
        vec3 k = normalize(n), e = normalize(eye); vec2 uv = gl_FragCoord.xy / size;
        // A thick lens turns the picture around, and the round edges bend it even more.
        vec2 lens = low + (uv - low) * vec2(-.7, -.85) + vec2(.0, .16), off = -k.xy * vec2(.16, .22);
        vec3 c = vec3(cloth(lens + off * .92, .1).r, cloth(lens + off, .1).g, cloth(lens + off * 1.1, .1).b);
        float edge = pow(1.0 - clamp(dot(k, e), 0.0, 1.0), 1.6);
        vec3 r = reflect(-e, k);
        float shine = smoothstep(.86, .98, dot(r, normalize(vec3(-.45, .75, .55)))) + .6 * smoothstep(.9, .99, dot(r, normalize(vec3(.8, .2, .45))));
        float sweep = smoothstep(.10, .0, abs(fract(own.x * .11 + own.y * .2 - time * .09) - .5) - .02) * .16;
        c = mix(c, tint, much) + sweep * .8 + edge * vec3(.55, .5, .46) + shine * .7;
        gl_FragColor = vec4(c, 1.0);
      }`,
    });
  const paints = [glass("#fff8ee", 0.62), glass("#14205a", 0.72)],
    dark = new THREE.MeshBasicMaterial({
      color: "#060a1c",
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });

  await document.fonts.ready;
  await breathe();
  const word = letters("AHSAN ULLAH", getComputedStyle(document.body).fontFamily, {
    weight: 900,
    stretch: "condensed",
    depth: 0.5,
    bevel: 0.07,
    round: 6,
  });
  await breathe();
  const parts = word.list.map((g, i) => {
    const turn = new THREE.Group(),
      back = new THREE.Group(),
      mesh = new THREE.Mesh(g.geometry, paints[i < 5 ? 0 : 1]),
      low = new THREE.Mesh(g.geometry, dark);
    mesh.position.y = low.position.y = -0.5;
    mesh.renderOrder = 1;
    low.renderOrder = 0;
    turn.add(mesh);
    back.add(low);
    scene.add(back, turn);
    return { turn, back, g, i, x: 0, y: 0, up: 0, body: Bodies.rectangle(0, 0, 10, 10) };
  });
  const row = (list: typeof parts) => list.reduce((s, q) => s + q.g.w + GAP, -GAP);

  const engine = Engine.create({ gravity: { x: 0, y: 1.9 }, enableSleeping: true });
  let W = 1,
    H = 1,
    unit = 1,
    base = -8,
    room = 20,
    two = false,
    live = false,
    fallen = false,
    floating = false,
    pull = 0,
    left = 0,
    frames = 0;
  /** Puts the letters on their places, or high above them. */
  const place = (high: boolean) => {
    Composite.clear(engine.world, false);
    const half = (room / unit / 2) * S,
      wall = (x: number) => Bodies.rectangle(x, -900, 200, 5000, { isStatic: true, friction: 0 });
    Composite.add(engine.world, [
      Bodies.rectangle(0, 150, 9000, 300, { isStatic: true, friction: 0.9 }),
      wall(-half - 100),
      wall(half + 100),
    ]);
    for (const q of parts) {
      const up = high ? (two ? 3.4 : 2.7) + ((q.i * 7) % 5) * 0.34 + (two && q.i < 5 ? 1.7 : 0) : 0;
      q.body = Bodies.rectangle(q.x * S, -(q.y + 0.5 + up) * S, q.g.w * S, S, {
        friction: 0.75,
        frictionStatic: 1.4,
        restitution: 0.14,
        density: 0.0016,
        sleepThreshold: 45,
      });
      Composite.add(engine.world, q.body);
    }
    fallen = false;
    moved(false);
  };
  const point = (x: number, y: number) => ({
    x: (((x / W - 0.5) * room) / unit) * S,
    y: -(((0.5 - y / H) * 20 - base) / unit) * S,
  });
  const under = (x: number, y: number) => {
    if (!live) return undefined;
    const p = point(x, y);
    return parts.find((q) => Query.point([q.body], p).length);
  };
  renderer.compile(scene, camera);

  return {
    size(w, h, dpr) {
      W = w;
      H = h;
      const ratio = Math.min(dpr, 1.25),
        [x, y, wide, tall, bow] = input.glass;
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      renderer.getDrawingBufferSize(shared.size.value);
      camera.aspect = w / h;
      camera.position.set(0, 0, DIST);
      camera.updateProjectionMatrix();
      shared.ratio.value = w / h;
      pane.box.value.set(x * ratio, (h - y - tall) * ratio, wide * ratio, tall * ratio);
      pane.bow.value = bow * ratio;
      pane.px.value = ratio * (w < 760 ? 0.55 : 1);
      pane.text.value = 1 - input.text / h;
      const was = `${two}${unit.toFixed(2)}${room.toFixed(1)}`;
      two = w < 760;
      room = (20 * camera.aspect * wide) / w;
      const line = two ? Math.max(row(parts.slice(0, 5)), row(parts.slice(5))) : row(parts) + SPACE;
      base = -10 + (20 * input.floor) / h;
      // The name is as large as the pane allows, and it never stands behind the words.
      unit = Math.min(
        (room * 0.965) / line,
        ((20 * (h - input.text - input.floor)) / h - 0.5) / (two ? 2.05 : 1.05),
      );
      for (const list of two ? [parts.slice(0, 5), parts.slice(5)] : [parts]) {
        let at = -(row(list) + (two ? 0 : SPACE)) / 2;
        for (const q of list) {
          if (!two && q.i === 5) at += SPACE;
          q.x = at + q.g.w / 2;
          q.y = two && q.i < 5 ? 1.01 : 0;
          at += q.g.w + GAP;
        }
      }
      if (was !== `${two}${unit.toFixed(2)}${room.toFixed(1)}`) place(!live);
    },
    draw(dt, t) {
      const k = dt ? 1 - Math.exp(-6 * dt) : 1;
      shared.time.value = t;
      pull += (input.end - pull) * k;
      shared.pull.value = pull;
      const hand = shared.hand.value;
      hand.x += (input.x / W - hand.x) * k * 0.6;
      hand.y += (1 - input.y / H - hand.y) * k * 0.6;
      if (live) {
        // The further the visitor pulls on, the lighter the letters get, until they float.
        engine.gravity.y = Math.max(-1, 1.9 - pull * 4.6);
        if (input.end > 0.02 !== floating) {
          floating = !floating;
          for (const q of parts) {
            Sleeping.set(q.body, false);
            if (floating) Body.setAngularVelocity(q.body, ((q.i % 3) - 1) * 0.006);
          }
        }
        left = Math.min(left + dt * 1000, 50);
        while (left >= 1000 / 60) {
          Engine.update(engine, 1000 / 60);
          left -= 1000 / 60;
        }
        if (++frames % 20 === 0) {
          const now =
            !floating &&
            parts.some(
              (q) =>
                q.body.speed < 1 &&
                (Math.abs(q.body.angle) > 0.3 || Math.abs(q.body.position.x / S - q.x) > 0.3),
            );
          if (now !== fallen) {
            fallen = now;
            moved(now);
          }
        }
      }
      const over = input.on ? under(input.x, input.y) : undefined;
      for (const q of parts) {
        q.up += ((over === q ? 1 : 0) - q.up) * (dt ? 1 - Math.exp(-9 * dt) : 1);
        const p = q.body.position,
          wave = Math.sin(t * 0.9 - q.i * 0.55);
        q.turn.position.set((p.x / S) * unit, base + (-p.y / S) * unit, q.up * unit * 0.3);
        q.turn.rotation.set(
          -q.up * 0.12,
          wave * 0.05 + q.up * 0.3 + Math.max(-0.7, Math.min(0.7, q.body.velocity.x * 0.03)),
          -q.body.angle,
        );
        q.turn.scale.setScalar(unit);
        q.back.position.set(q.turn.position.x + unit * 0.045, q.turn.position.y - unit * 0.03, -unit * 0.4);
        q.back.rotation.copy(q.turn.rotation);
        q.back.scale.copy(q.turn.scale);
        q.turn.visible = q.back.visible = live;
      }
      renderer.render(scene, camera);
    },
    drop() {
      if (live) return;
      live = true;
      place(true);
    },
    reset() {
      live = false;
      place(true);
    },
    push(x, y, vx, vy) {
      const q = under(x, y);
      if (!q) return;
      const speed = Math.min(1, Math.hypot(vx, vy) / 30);
      if (speed < 0.14 || q.body.speed > 9) return;
      Sleeping.set(q.body, false);
      // A blow above the middle tips the letter forward, a blow below it knocks the foot away.
      const side = Math.sign(vx) || 1,
        high = point(x, y).y < q.body.position.y ? 1 : -0.6;
      Body.setVelocity(q.body, { x: side * speed * 6.5, y: -speed * 7.5 + Math.min(0, vy / 12) });
      Body.setAngularVelocity(q.body, side * high * speed * 0.085);
    },
    hop(x, y) {
      const q = under(x, y);
      if (!q) return;
      Sleeping.set(q.body, false);
      Body.setVelocity(q.body, { x: ((q.i * 13) % 7) - 3, y: -17 });
      Body.setAngularVelocity(q.body, (q.i % 2 ? 1 : -1) * 0.045);
    },
    over: (x, y) => !!under(x, y),
    end() {
      Composite.clear(engine.world, false);
      Engine.clear(engine);
      for (const q of parts) q.g.geometry.dispose();
      paints.forEach((m) => m.dispose());
      dark.dispose();
      ground.geometry.dispose();
      ground.material.dispose();
      renderer.dispose();
    },
  };
}
