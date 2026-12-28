import type { Paint } from "@/data/order";

/** The visitor's own site, drawn while they fill in the form. The 3D scene and the plain version use the same drawings. */
export const SITE = [1280, 800] as const,
  PHONE = [420, 860] as const;
type C = CanvasRenderingContext2D;
const cream = "#fbf7f0",
  ink = "#0d1019",
  sand = "#e6ddcf";
let family = "sans-serif";
export const useFont = (f: string) => {
  family = f;
};

const box = (c: C, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
/** Writes a line and makes it smaller until it fits. Returns its width. */
function say(
  c: C,
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  max: number,
  align: CanvasTextAlign = "left",
  weight = 800,
) {
  c.textAlign = align;
  c.textBaseline = "alphabetic";
  c.fillStyle = fill;
  let s = size;
  do {
    c.font = `${weight} ${s}px ${family}`;
    if (c.measureText(text).width <= max) break;
    s *= 0.94;
  } while (s > 9);
  c.fillText(text, x, y);
  return c.measureText(text).width;
}
const lines = (c: C, x: number, y: number, widths: number[], fill: string, h = 14, gap = 28) =>
  widths.forEach((w, i) => box(c, x, y + i * gap, w, h, h / 2, fill));
export const shown = (name: string) => name.trim() || "Your name";

export function drawSite(c: C, type: number, name: string, p: Paint) {
  const [W, H] = SITE,
    n = shown(name);
  c.clearRect(0, 0, W, H);
  if (type === 0) {
    box(c, 0, 0, W, H, 0, p.dark);
    // A stage with a floor, and the name as large as it can be behind the 3D letter.
    c.fillStyle = p.main;
    c.beginPath();
    c.ellipse(W / 2, H * 0.98, W * 0.62, H * 0.42, 0, 0, 7);
    c.fill();
    say(c, n, W / 2, 292, 190, cream, W - 150, "center");
    say(c, n, 56, 78, 30, cream, 420);
    box(c, W - 226, 38, 170, 60, 16, cream);
    say(c, "Contact", W - 141, 78, 26, p.dark, 140, "center", 700);
  } else if (type === 1) {
    box(c, 0, 0, W, H, 0, cream);
    say(c, n, 56, 82, 34, ink, 460);
    lines(c, 700, 62, [90], "#c9bfae");
    lines(c, 820, 62, [90], "#c9bfae");
    lines(c, 940, 62, [90], "#c9bfae");
    box(c, W - 226, 38, 170, 60, 16, p.main);
    say(c, "Order", W - 141, 78, 26, p.on, 140, "center", 700);
    box(c, 40, 130, W - 80, 400, 34, p.main);
    say(c, "Welcome to", 96, 268, 58, p.on, 600, "left", 650);
    say(c, n, 96, 366, 104, p.on, 690);
    box(c, 96, 418, 230, 68, 18, p.on);
    say(c, "See the menu", 211, 462, 27, p.on === cream ? p.dark : cream, 200, "center", 700);
    for (let i = 0; i < 3; i++) {
      const x = 40 + i * 408;
      box(c, x, 562, 384, 260, 26, sand);
      lines(c, x + 30, 720, [210, 150], "#b9ae9d");
    }
  } else if (type === 2) {
    box(c, 0, 0, W, H, 0, "#121728");
    say(c, `${n}: daily work`, 56, 92, 44, cream, 1100);
    const at = [
        [70, 330],
        [470, 330],
        [870, 210],
        [870, 450],
      ] as const,
      words = ["New message", "Read and sort", "Write the reply", "Save it in the list"];
    c.strokeStyle = p.main === "#20263a" ? "#8f9bc4" : p.main;
    c.lineWidth = 10;
    c.lineCap = "round";
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [1, 3],
    ]) {
      const [x, y] = at[a],
        [u, v] = at[b];
      c.beginPath();
      c.moveTo(x + 340, y + 75);
      c.bezierCurveTo(x + 390, y + 75, u - 60, v + 75, u, v + 75);
      c.stroke();
    }
    at.forEach(([x, y], i) => {
      box(c, x, y, 340, 150, 26, i === 1 ? p.main : "#232b45");
      box(c, x + 26, y + 48, 54, 54, 14, i === 1 ? p.on : "#f3b431");
      say(c, words[i], x + 104, y + 87, 29, i === 1 ? p.on : cream, 215, "left", 700);
    });
    box(c, 70, 680, W - 140, 72, 20, "#232b45");
    say(c, "You look at the result and say yes.", 104, 726, 28, "#cfd3df", 900, "left", 600);
  } else if (type === 3) {
    box(c, 0, 0, W, H, 0, "#efe8dc");
    box(c, 0, 0, 290, H, 0, p.main);
    say(c, n, 36, 84, 36, p.on, 224);
    ["Today", "Orders", "Customers", "Staff", "Reports"].forEach((w, i) => {
      if (!i) box(c, 20, 138, 250, 58, 14, p.on);
      say(c, w, 44, 177 + i * 72, 27, i ? p.on : p.on === cream ? p.dark : cream, 200, "left", 650);
    });
    say(c, "Today", 336, 88, 46, ink, 400);
    for (let i = 0; i < 3; i++) {
      box(c, 336 + i * 304, 130, 280, 150, 22, cream);
      lines(c, 362 + i * 304, 162, [120], "#c9bfae");
      box(c, 362 + i * 304, 206, 150 + i * 30, 40, 12, i === 1 ? p.main : "#d9cfbf");
    }
    box(c, 336, 306, 888, 454, 22, cream);
    lines(c, 366, 342, [190], "#c9bfae");
    for (let i = 0; i < 4; i++) {
      c.fillStyle = "#e9e1d4";
      c.fillRect(366, 420 + i * 84, 828, 3);
    }
  } else if (type === 5) {
    // An agent that reads the papers of a business and answers from them, with the page it used.
    box(c, 0, 0, W, H, 0, "#efe8dc");
    box(c, 0, 0, 400, H, 0, "#121728");
    say(c, "Your papers", 48, 92, 40, cream, 320);
    ["Price list", "Rules for refunds", "Product guide", "Old questions"].forEach((w, i) => {
      box(c, 36, 138 + i * 104, 328, 82, 20, i === 1 ? "#f3b431" : "#232b45");
      box(c, 58, 158 + i * 104, 34, 42, 6, i === 1 ? ink : "#8f9bc4");
      say(c, w, 112, 189 + i * 104, 27, i === 1 ? ink : cream, 235, "left", 700);
    });
    say(c, `${n}: AI agent`, 452, 92, 40, ink, 780);
    box(c, 720, 150, 504, 92, 28, "#2c56d3");
    say(c, "Can I return a broken lamp?", 752, 206, 30, cream, 440, "left", 650);
    box(c, 452, 276, 640, 236, 28, cream);
    say(c, "Yes. You have 14 days.", 488, 340, 34, ink, 560);
    say(c, "Send a photo, and we bring", 488, 392, 30, ink, 560, "left", 600);
    say(c, "a new one to your door.", 488, 434, 30, ink, 560, "left", 600);
    box(c, 488, 458, 318, 38, 12, "#f3b431");
    say(c, "From: Rules for refunds, page 2", 504, 484, 19, ink, 290, "left", 700);
    box(c, 452, 690, 660, 74, 22, cream);
    lines(c, 486, 720, [260], "#cfc5b4");
    box(c, 1134, 690, 90, 74, 22, "#2c56d3");
  } else if (type === 6) {
    // A film with the name of the visitor as its title, in the program that cuts it.
    box(c, 0, 0, W, H, 0, "#10131c");
    say(c, `${n}: the film`, 40, 58, 30, cream, 700, "left", 700);
    box(c, W - 210, 22, 170, 54, 14, "#ff6b2c");
    say(c, "Export", W - 125, 58, 25, ink, 140, "center", 700);
    box(c, 40, 100, 220, 380, 16, "#1b2030");
    [p.main, "#f3b431", sand].forEach((f, i) => box(c, 58, 118 + i * 118, 184, 104, 12, f));
    box(c, 284, 100, 956, 380, 12, p.main);
    c.fillStyle = "#f3b431";
    c.beginPath();
    c.arc(1090, 300, 118, 0, 7);
    c.fill();
    say(c, n, 336, 322, 112, p.on, 630);
    lines(c, 340, 362, [300], "#0d101955", 16);
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(1062, 248);
    c.lineTo(1062, 352);
    c.lineTo(1150, 300);
    c.fill();
    const track = (y: number, list: [number, number, string][]) => {
      box(c, 40, y, W - 80, 74, 12, "#1b2030");
      list.forEach(([x, w, f]) => box(c, 40 + x, y, w, 74, 12, f));
    };
    track(520, [
      [60, 220, cream],
      [420, 300, cream],
      [900, 200, cream],
    ]);
    track(606, [
      [0, 330, p.main],
      [338, 250, "#f3b431"],
      [596, 360, p.main],
      [964, 236, sand],
    ]);
    track(692, [[0, 1200, "#23407a"]]);
    for (let i = 0; i < 98; i++) {
      const h = 8 + 40 * Math.abs(Math.sin(i * 0.7) * Math.sin(i * 0.13 + 1));
      box(c, 56 + i * 12, 729 - h / 2, 6, h, 3, "#9fc0ff");
    }
    box(c, 604, 500, 5, 280, 2, "#ff6b2c");
    box(c, 594, 496, 25, 22, 5, "#ff6b2c");
  } else if (type === 7) {
    // The same ad in the places where it runs, and the line of the visits.
    box(c, 0, 0, W, H, 0, "#e6ddcf");
    say(c, `${n}: new ad`, 48, 78, 40, ink, 760);
    box(c, W - 260, 32, 212, 62, 16, p.main);
    say(c, "Start the ad", W - 154, 72, 26, p.on, 180, "center", 700);
    box(c, 48, 130, 380, 380, 22, cream);
    box(c, 48, 130, 380, 250, 22, p.main);
    say(c, n, 238, 280, 62, p.on, 320, "center");
    box(c, 72, 412, 332, 72, 16, "#f3b431");
    say(c, "Send a message", 238, 458, 28, ink, 290, "center", 700);
    box(c, 456, 130, 776, 250, 22, cream);
    box(c, 488, 160, 520, 56, 28, sand);
    say(c, "Ad", 490, 262, 22, ink, 60, "left", 800);
    say(c, `${n}, open today`, 490, 306, 38, "#1c4fb8", 700);
    lines(c, 490, 334, [520], "#cfc5b4");
    box(c, 456, 408, 776, 344, 22, cream);
    say(c, "Visits", 490, 462, 30, ink, 300, "left", 700);
    say(c, "Example", 1200, 462, 22, "#6b6458", 200, "right", 600);
    c.strokeStyle = p.main;
    c.lineWidth = 12;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(496, 706);
    c.bezierCurveTo(640, 690, 680, 640, 790, 650);
    c.bezierCurveTo(920, 660, 960, 560, 1040, 566);
    c.bezierCurveTo(1110, 570, 1140, 510, 1190, 500);
    c.stroke();
    box(c, 48, 538, 380, 214, 22, "#1c2750");
    say(c, "Who sees it", 80, 594, 28, cream, 300, "left", 700);
    box(c, 80, 624, 190, 46, 12, "#f3b431");
    say(c, "Near you", 175, 656, 23, ink, 160, "center", 700);
    box(c, 80, 684, 250, 46, 12, cream);
    say(c, "Looking for it", 205, 716, 23, ink, 220, "center", 700);
  } else {
    box(c, 0, 0, W, H, 0, "#d8d0c3");
    box(c, 0, 0, W, 66, 0, ink);
    say(c, `${n}, design 1`, 30, 43, 24, cream, 600, "left", 600);
    box(c, 70, 120, 700, 620, 10, cream);
    box(c, 70, 120, 700, 330, 10, p.main);
    say(c, n, 110, 330, 88, p.on, 610);
    lines(c, 114, 372, [360, 280], p.on === cream ? "#ffffff88" : "#0d101988");
    lines(c, 110, 500, [240, 190, 210], "#cfc5b4");
    box(c, 420, 494, 300, 200, 14, "#e6ddcf");
    c.strokeStyle = "#ff6b2c";
    c.lineWidth = 5;
    c.strokeRect(94, 232, 640, 124);
    for (const [x, y] of [
      [94, 232],
      [734, 232],
      [94, 356],
      [734, 356],
    ]) {
      box(c, x - 10, y - 10, 20, 20, 3, cream);
      c.strokeRect(x - 10, y - 10, 20, 20);
    }
    box(c, 850, 120, 350, 620, 34, cream);
    box(c, 850, 120, 350, 290, 34, p.main);
    say(c, n, 1025, 290, 54, p.on, 290, "center");
    lines(c, 890, 460, [260, 200, 230], "#cfc5b4");
    box(c, 890, 620, 270, 70, 18, ink);
  }
}

export function drawPhone(c: C, type: number, name: string, p: Paint) {
  const [W, H] = PHONE,
    n = shown(name);
  box(c, 0, 0, W, H, 0, cream);
  if (type === 2 || type === 5) {
    box(c, 0, 0, W, H, 0, "#e6ddcf");
    box(c, 0, 0, W, 130, 0, p.main);
    say(c, n, 34, 92, 34, p.on, W - 68);
    const say2 = (y: number, mine: boolean, t: string[]) => {
      box(c, mine ? 110 : 26, y, 284, 40 + t.length * 36, 24, mine ? p.main : cream);
      t.forEach((l, i) =>
        say(c, l, mine ? 134 : 50, y + 46 + i * 36, 25, mine ? p.on : ink, 240, "left", 600),
      );
    };
    say2(170, false, ["Hello, are you", "open today?"]);
    say2(312, true, ["Yes, we are open.", "Can I help you?"]);
    say2(454, false, ["I want to order."]);
    say2(560, true, ["Good. What would", "you like?"]);
    box(c, 26, 770, W - 52, 60, 30, cream);
    return;
  }
  if (type === 6 || type === 7) {
    // An upright video, or the ad between other videos.
    box(c, 0, 0, W, H, 0, type === 6 ? p.main : "#f3b431");
    c.fillStyle = type === 6 ? "#f3b431" : p.main;
    c.beginPath();
    c.arc(W * 0.62, H * 0.62, 190, 0, 7);
    c.fill();
    say(c, n, 36, 190, 70, ink, W - 72);
    lines(c, 38, 222, [230], "#0d101966", 14);
    if (type === 6) {
      c.fillStyle = ink;
      c.beginPath();
      c.moveTo(W * 0.62 - 42, H * 0.62 - 62);
      c.lineTo(W * 0.62 - 42, H * 0.62 + 62);
      c.lineTo(W * 0.62 + 62, H * 0.62);
      c.fill();
      box(c, 36, H - 62, W - 72, 12, 6, "#0d101955");
      box(c, 36, H - 62, 190, 12, 6, ink);
    } else {
      box(c, 26, H - 120, W - 52, 84, 22, ink);
      say(c, "Send a message", W / 2, H - 67, 31, cream, 300, "center", 700);
    }
    return;
  }
  box(c, 0, 0, W, H * 0.56, 0, type === 0 ? p.dark : p.main);
  say(c, n, W / 2, 270, 66, type === 0 ? cream : p.on, W - 60, "center");
  lines(c, W / 2 - 110, 310, [220], type === 0 || p.on === cream ? "#ffffff77" : "#0d101977");
  if (type === 0) {
    c.fillStyle = p.main;
    c.beginPath();
    c.ellipse(W / 2, H * 0.6, W * 0.7, 150, 0, 0, 7);
    c.fill();
    box(c, 0, H * 0.6, W, H, 0, cream);
  }
  lines(c, 36, H * 0.66, [300, 240, 270], "#cfc5b4", 16, 34);
  box(c, 36, H - 130, W - 72, 78, 22, ink);
  say(c, "Contact us", W / 2, H - 80, 29, cream, 260, "center", 700);
}

/** Small pieces that stand in front of the screen in 3D. */
export function drawChip(c: C, w: number, h: number, kind: string, p: Paint) {
  c.clearRect(0, 0, w, h);
  if (kind === "order") {
    box(c, 0, 0, w, h, 0, p.main);
    say(c, "Order on WhatsApp", w / 2, h * 0.62, h * 0.34, p.on, w * 0.86, "center");
  } else if (kind === "open") {
    box(c, 0, 0, w, h, 0, cream);
    c.fillStyle = "#1c7449";
    c.beginPath();
    c.arc(h * 0.52, h / 2, h * 0.17, 0, 7);
    c.fill();
    say(c, "Open now", h * 0.92, h * 0.62, h * 0.36, ink, w - h * 1.2);
  } else if (kind === "find") {
    box(c, 0, 0, w, h, 0, "#d5e0d0");
    c.strokeStyle = cream;
    c.lineWidth = h * 0.09;
    for (const [a, b, d, e] of [
      [0, 0.3, 1, 0.55],
      [0.3, 0, 0.45, 1],
      [0.75, 0, 0.66, 1],
    ]) {
      c.beginPath();
      c.moveTo(a * w, b * h);
      c.lineTo(d * w, e * h);
      c.stroke();
    }
    c.fillStyle = p.main;
    c.beginPath();
    c.arc(w * 0.52, h * 0.4, h * 0.17, Math.PI * 0.85, Math.PI * 2.15);
    c.lineTo(w * 0.52, h * 0.76);
    c.fill();
    c.fillStyle = cream;
    c.beginPath();
    c.arc(w * 0.52, h * 0.39, h * 0.065, 0, 7);
    c.fill();
  } else if (kind === "ask") {
    box(c, 0, 0, w, h, 0, cream);
    say(c, "Hello, are you open?", w / 2, h * 0.61, h * 0.32, ink, w * 0.84, "center", 700);
  } else if (kind === "reply") {
    box(c, 0, 0, w, h, 0, p.main);
    say(c, "Yes. Can I help you?", w / 2, h * 0.61, h * 0.32, p.on, w * 0.84, "center", 700);
  } else if (kind === "caption") {
    box(c, 0, 0, w, h, 0, cream);
    say(c, "Captions are ready", w / 2, h * 0.61, h * 0.32, ink, w * 0.84, "center", 700);
  } else if (kind === "near") {
    box(c, 0, 0, w, h, 0, cream);
    say(c, "Seen by people near you", w / 2, h * 0.61, h * 0.32, ink, w * 0.86, "center", 700);
  } else if (kind === "done") {
    box(c, 0, 0, w, h, 0, "#f3b431");
    say(c, "Saved in your list", w / 2, h * 0.61, h * 0.32, ink, w * 0.84, "center", 700);
  } else
    box(
      c,
      0,
      0,
      w,
      h,
      0,
      kind === "main" ? p.main : kind === "dark" ? p.dark : kind === "sand" ? "#e6ddcf" : ink,
    );
}
/** The first letter of the name, for the solid letter of a 3D site. */
export function drawLetter(c: C, size: number, name: string) {
  c.clearRect(0, 0, size, size);
  const first = [...new Intl.Segmenter().segment(shown(name))][0].segment.toLocaleUpperCase();
  say(c, first, size / 2, size * 0.84, size * 0.98, "#fff", size * 0.94, "center", 900);
}
