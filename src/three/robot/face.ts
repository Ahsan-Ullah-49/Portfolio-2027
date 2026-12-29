import * as THREE from "three";

/** The shapes his eyes and mouth can take. The number is the one the shader knows. */
export const EYES = {
  dot: 0,
  glad: 1,
  heart: 2,
  star: 3,
  cross: 4,
  shut: 5,
  wide: 6,
  flat: 7,
  sad: 8,
} as const;
export const MOUTHS = { smile: 0, open: 1, round: 2, line: 3, grin: 4, down: 5, wave: 6 } as const;
export type Eye = keyof typeof EYES;
export type Mouth = keyof typeof MOUTHS;

/*
 * The face is drawn by the graphics chip from distances, not from a picture. That keeps it sharp at every size,
 * and one shape can melt into the next.
 */
const fragment = /* glsl */ `
varying vec2 v;
uniform float eyeA, eyeB, eyeMix, mouthA, mouthB, mouthMix, open, time, blush, lidL, lidR;
uniform vec2 look;
uniform vec3 ink, warm, red;

float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float bar(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r;
}
/* A bow that opens downwards: half of a ring with round ends. */
float bow(vec2 p, float r, float w) {
  p.x = abs(p.x);
  return p.y > 0.0 ? abs(length(p) - r) - w : length(p - vec2(r, 0.0)) - w;
}
float heart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}
float star(vec2 p, float r, float rf) {
  const vec2 k1 = vec2(0.809016994375, -0.587785252292), k2 = vec2(-0.809016994375, -0.587785252292);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
/* The light that falls into an eye: two small round holes, on the same side in both eyes. */
float shine(float d, vec2 p, float side, float lid) {
  if (lid < 0.6) return d;
  vec2 q = vec2(p.x * side, p.y);
  return max(d, max(0.044 - length(q - vec2(-0.034, 0.07)), 0.02 - length(q - vec2(0.045, -0.055))));
}
/* p.x grows towards the outside of the face, for both eyes. */
float eye(float kind, vec2 p, float lid, float side) {
  vec2 q = vec2(p.x, p.y / max(lid, 0.09));
  if (kind < 0.5) return shine(box(q, vec2(0.118, 0.17), 0.118) * max(lid, 0.3), p, side, lid);
  if (kind < 1.5) return bow(p + vec2(0.0, 0.04), 0.112, 0.038);
  if (kind < 2.5) { float s = 0.245 + 0.02 * sin(time * 9.0); return heart((p + vec2(0.0, 0.135)) / s) * s; }
  if (kind < 3.5) { float a = time * 1.6, c = cos(a), s = sin(a); return star(mat2(c, -s, s, c) * p, 0.165, 0.46) - 0.012; }
  if (kind < 4.5) { float a = time * 7.0, r = length(p), t = atan(p.y, p.x) + a; return max(abs(fract(r / 0.075 - t / 6.28318) - 0.5) * 0.075 - 0.0165, r - 0.15); }
  if (kind < 5.5) return bow(vec2(p.x, -p.y - 0.01), 0.108, 0.03);
  if (kind < 6.5) return shine(length(vec2(q.x, p.y / max(lid, 0.09))) - 0.172, p, side, lid);
  if (kind < 7.5) return max(box(p, vec2(0.1, 0.13), 0.09), p.y - 0.015);
  return shine(max(box(p, vec2(0.112, 0.155), 0.11), p.y * 0.86 + p.x * 0.62 - 0.07), p + vec2(0.0, 0.05), side, lid);
}
float mouth(float kind, vec2 p) {
  if (kind < 0.5) return bow(vec2(p.x, -p.y - 0.02), 0.062, 0.021);
  if (kind < 1.5) return box(p, vec2(0.1 - open * 0.018, 0.028 + open * 0.075), 0.028 + open * 0.06);
  if (kind < 2.5) return abs(length(p) - 0.058) - 0.022;
  if (kind < 3.5) return bar(p, vec2(-0.075, 0.0), vec2(0.075, 0.0), 0.022);
  if (kind < 4.5) return max(length(p - vec2(0.0, 0.055)) - 0.15, p.y - 0.045) - 0.012;
  if (kind < 5.5) return bow(p + vec2(0.0, 0.045), 0.08, 0.024);
  return (abs(p.y - sin(p.x * 48.0) * 0.022) - 0.02) * 0.75 + max(abs(p.x) - 0.12, 0.0);
}
/* px is the size of one pixel. */
float cover(float d, float px) { return 1.0 - smoothstep(-0.6, 0.6, d / px); }

void main() {
  vec2 p = (v - 0.5) * vec2(1.42, 0.97) - look;
  float px = max(length(fwidth(v)) * 0.85, 0.0005), side = sign(p.x);
  vec2 e = vec2(abs(p.x) - 0.292, p.y - 0.045);
  float lid = side < 0.0 ? lidL : lidR;
  float eyes = mix(eye(eyeA, e, lid, side), eye(eyeB, e, lid, side), eyeMix);
  vec2 m = p - vec2(0.0, -0.185);
  float lips = mix(mouth(mouthA, m), mouth(mouthB, m), mouthMix);
  float cheek = length((p - vec2(side * 0.5, -0.15)) / vec2(1.0, 0.6)) - 0.088;
  float a = max(cover(eyes, px), cover(lips, px)), c = cover(cheek, px) * blush;
  /* The tongue lies at the bottom of an open mouth. */
  float wide = mix(step(0.5, mouthA) * step(mouthA, 1.5) + step(3.5, mouthA) * step(mouthA, 4.5), step(0.5, mouthB) * step(mouthB, 1.5) + step(3.5, mouthB) * step(mouthB, 4.5), mouthMix);
  float deep = mix(0.05, 0.085, step(3.5, mouthB)) + (mouthB < 1.5 ? open * 0.05 : 0.0);
  float tongue = cover(length((m + vec2(0.0, deep)) / vec2(1.25, 1.0)) - 0.052, px) * cover(lips + 0.012, px) * wide;
  vec3 light = mix(ink, vec3(1.0, 0.8, 0.6), clamp(-e.y * 2.2, 0.0, 0.55) * step(-0.1, m.y - 0.02));
  gl_FragColor = vec4(mix(warm, mix(light, red, tongue), a), max(a, c));
  #include <colorspace_fragment>
}`;

/** The material of the face, and the way to change what it shows. */
export function makeFace() {
  const u = {
    eyeA: { value: 0 },
    eyeB: { value: 0 },
    eyeMix: { value: 1 },
    mouthA: { value: 0 },
    mouthB: { value: 0 },
    mouthMix: { value: 1 },
    open: { value: 0 },
    time: { value: 0 },
    blush: { value: 0.7 },
    lidL: { value: 1 },
    lidR: { value: 1 },
    look: { value: new THREE.Vector2() },
    ink: { value: new THREE.Color("#ffefd9") },
    warm: { value: new THREE.Color("#ff6f4a") },
    red: { value: new THREE.Color("#ff5a45") },
  };
  const material = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    vertexShader:
      "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: fragment,
  });
  const turn = (from: { value: number }, to: { value: number }, mix: { value: number }, next: number) => {
    if (to.value === next) return;
    from.value = to.value;
    to.value = next;
    mix.value = 0;
  };
  return {
    material,
    u,
    show(eye: Eye, mouth: Mouth) {
      turn(u.eyeA, u.eyeB, u.eyeMix, EYES[eye]);
      turn(u.mouthA, u.mouthB, u.mouthMix, MOUTHS[mouth]);
    },
    move(dt: number, time: number) {
      u.time.value = time;
      u.eyeMix.value = Math.min(1, u.eyeMix.value + dt * 8);
      u.mouthMix.value = Math.min(1, u.mouthMix.value + dt * 9);
    },
  };
}
