import type { Sound } from "@/three/robot/acts";

/*
 * The sounds of the robot. They are made on the spot from tones and noise, so there is no file to load.
 * Nothing plays before the visitor has clicked or touched something, and the choice "off" is remembered.
 */
const KEY = "enter-sound";
let ctx: AudioContext | null = null,
  out: GainNode | null = null,
  hush: AudioBuffer | null = null,
  on = true;

export function soundOn() {
  try {
    on = localStorage.getItem(KEY) !== "off";
  } catch {
    // Private windows may refuse the storage. Then the choice lasts for this visit.
  }
  return on;
}
export function setSound(next: boolean) {
  on = next;
  try {
    localStorage.setItem(KEY, next ? "on" : "off");
  } catch {}
  if (!next) out?.gain.setTargetAtTime(0, ctx!.currentTime, 0.02);
}

/** Call this from a click or a touch: browsers only allow sound after one. */
export function wake() {
  if (!on || typeof AudioContext === "undefined") return;
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    const soft = ctx.createDynamicsCompressor();
    out.connect(soft).connect(ctx.destination);
    hush = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
    const d = hush.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  out!.gain.setTargetAtTime(0.32, ctx.currentTime, 0.01);
  void ctx.resume();
}

type Wave = OscillatorType;
/** One tone that slides from one pitch to another. */
function tone(from: number, to: number, long: number, vol = 0.4, wait = 0, wave: Wave = "triangle") {
  const t = ctx!.currentTime + wait,
    o = ctx!.createOscillator(),
    g = ctx!.createGain();
  o.type = wave;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  o.connect(g).connect(out!);
  o.start(t);
  o.stop(t + long + 0.02);
}
/** A short breath of noise around one pitch. */
function noise(from: number, to: number, long: number, vol = 0.4, wait = 0, narrow = 1.2) {
  const t = ctx!.currentTime + wait,
    s = ctx!.createBufferSource(),
    f = ctx!.createBiquadFilter(),
    g = ctx!.createGain();
  s.buffer = hush;
  f.type = "bandpass";
  f.Q.value = narrow;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  s.connect(f).connect(g).connect(out!);
  s.start(t);
  s.stop(t + long);
}

/** The song of the dance: four bars at 116 beats in a minute. */
function song() {
  const beat = 60 / 116,
    bass = [110, 110, 87.3, 98],
    lead = [440, 0, 523, 659, 0, 587, 523, 0, 440, 523, 0, 784, 659, 0, 587, 494];
  for (let bar = 0; bar < 4; bar++)
    for (let i = 0; i < 4; i++) {
      const t = (bar * 4 + i) * beat;
      tone(150, 45, 0.16, 0.8, t, "sine");
      if (i % 2) noise(1900, 1500, 0.12, 0.3, t);
      noise(8000, 7000, 0.04, 0.12, t + beat / 2, 3);
      tone(bass[bar], bass[bar], beat * 0.45, 0.34, t, "square");
      tone(bass[bar] * 2, bass[bar] * 2, beat * 0.3, 0.16, t + beat / 2, "square");
      const n = lead[(i * 2 + bar * 4) % 16],
        n2 = lead[(i * 2 + 1 + bar * 4) % 16];
      if (n) tone(n, n, beat * 0.42, 0.24, t);
      if (n2) tone(n2, n2, beat * 0.42, 0.24, t + beat / 2);
    }
}

const list: Record<Sound, () => void> = {
  pop: () => tone(320, 880, 0.09, 0.5, 0, "sine"),
  boing: () => {
    tone(170, 520, 0.16, 0.5, 0, "sine");
    tone(520, 300, 0.14, 0.25, 0.14, "sine");
  },
  giggle: () => [880, 1040, 920, 1120, 980].forEach((f, i) => tone(f, f * 1.18, 0.075, 0.32, i * 0.085)),
  clap: () => {
    noise(1500, 900, 0.13, 1);
    tone(620, 1240, 0.14, 0.35, 0.05);
  },
  whoosh: () => noise(300, 2400, 0.42, 0.5),
  key: () => noise(2200 + Math.random() * 900, 1500, 0.035, 0.3, 0, 2.5),
  tick: () => tone(700, 540, 0.06, 0.35),
  step: () => noise(420, 210, 0.05, 0.4),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 0.32, i * 0.085)),
  lose: () => [392, 349, 294].forEach((f, i) => tone(f, f * 0.94, 0.26, 0.3, i * 0.19)),
  purr: () => {
    for (let i = 0; i < 12; i++) tone(92, 84, 0.06, 0.34, i * 0.075, "sine");
    tone(784, 1175, 0.3, 0.2, 0.1, "sine");
  },
  dizzy: () => {
    for (let i = 0; i < 5; i++) tone(i % 2 ? 520 : 400, i % 2 ? 400 : 520, 0.24, 0.24, i * 0.23, "sine");
  },
  sneeze: () => {
    noise(3200, 900, 0.24, 0.8);
    tone(900, 300, 0.15, 0.3);
  },
  yawn: () => {
    tone(330, 520, 0.5, 0.22, 0, "sine");
    tone(520, 210, 0.9, 0.22, 0.45, "sine");
  },
  hey: () => {
    tone(587, 740, 0.09, 0.32);
    tone(880, 988, 0.13, 0.32, 0.1);
  },
  ouch: () => tone(440, 220, 0.2, 0.34, 0, "sawtooth"),
  wow: () => tone(420, 1100, 0.2, 0.34, 0, "sine"),
  beat: () => tone(140, 50, 0.12, 0.6, 0, "sine"),
  song,
};

/** Plays a sound of the robot, if the visitor has touched the page and has not switched them off. */
export function play(name: Sound) {
  if (on && ctx?.state === "running") list[name]();
}
/** One syllable of his voice while he answers. */
export function blip() {
  if (on && ctx?.state === "running") {
    const f = 520 + Math.random() * 360;
    tone(f, f * (0.9 + Math.random() * 0.25), 0.055, 0.1);
  }
}
/** Silence at once, for example when a dance is stopped. */
export function quiet() {
  if (!ctx) return;
  out!.disconnect();
  out = ctx.createGain();
  out.gain.value = on ? 0.32 : 0;
  out.connect(ctx.destination);
}
