import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { breathe, tileBlock } from "@/ui/tiles3d";
import {
  clear,
  face,
  makeRenderer,
  picture,
  roundRect,
  screenMaterial,
  slab,
  studio,
  type Stage,
} from "./kit";

/** `rise` brings the laptop in, `open` lifts the lid, `at` is the service in front with its fraction, `turn` is the hand of the visitor, `pop` pulls the parts back in. */
export type LaptopInput = {
  rise: number;
  open: number;
  at: number;
  turn: number;
  pop: number;
  nx: number;
  ny: number;
};
export type LaptopStage = Stage & { pick: (x: number, y: number) => boolean };

const FOV = 28,
  FAR = 5 / Math.tan((FOV / 2) * (Math.PI / 180)),
  DEEP = 4.3,
  WIDE = 6.4,
  SW = 6.14,
  SH = 3.84;
/** The menu bar of the Mac, on a screen of 1280 by 800. */
const BAR = 27;
/** The apple on the lid, drawn on a field of 24 by 24. */
const APPLE =
  "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701";
/** The logo of LYNORM on a field of 100: three pieces and their colours. */
const LYNORM: [string, string][] = [
  ["#dcebf7", "M0 0 26 0 26 70.460 0 96.460Z"],
  ["#dcebf7", "M29.540 74 100 74 100 100 3.540 100Z"],
  ["#f24424", "M33 67 100 67 100 0Z"],
];
/** The keys of a MacBook, row by row, with their widths. */
const KEYS: [string, number][][] = [
  [
    ["esc", 1.5],
    ..."F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12".split(" ").map((k): [string, number] => [k, 1]),
    ["", 1],
  ],
  [..."` 1 2 3 4 5 6 7 8 9 0 - =".split(" ").map((k): [string, number] => [k, 1]), ["delete", 1.5]],
  [["tab", 1.5], ..."Q W E R T Y U I O P [ ] \\".split(" ").map((k): [string, number] => [k, 1])],
  [
    ["caps lock", 1.75],
    ..."A S D F G H J K L ; '".split(" ").map((k): [string, number] => [k, 1]),
    ["return", 1.75],
  ],
  [
    ["shift", 2.25],
    ..."Z X C V B N M , . /".split(" ").map((k): [string, number] => [k, 1]),
    ["shift", 2.25],
  ],
  [
    ["fn", 1],
    ["control", 1],
    ["option", 1],
    ["command", 1.25],
    ["", 5],
    ["command", 1.25],
    ["option", 1],
  ],
];
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
const back = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

/** One part that leaves the screen: where it starts, where it hangs in the air, and how it is turned there. */
type Part = {
  o: THREE.Object3D;
  from: [number, number];
  to: [number, number, number];
  rot?: [number, number, number];
  size?: number;
  late?: number;
  still?: boolean;
};
type Show = { group: THREE.Group; parts: Part[]; step?: (k: number, time: number) => void };

export async function laptopScene(
  canvas: HTMLCanvasElement,
  input: LaptopInput,
  grounds: string[],
): Promise<LaptopStage> {
  const renderer = makeRenderer(canvas, true),
    scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(FOV, 1, 1, 60);
  camera.position.z = FAR;
  await breathe();
  scene.environment = studio(renderer);
  await breathe();
  scene.environmentIntensity = 0.62;
  const key = new THREE.DirectionalLight("#ffffff", 2.3);
  key.position.set(-4, 7, 9);
  scene.add(key, new THREE.HemisphereLight("#ffffff", "#8b93a6", 0.72));

  const load = (n: string) => picture(n, renderer);
  const pics: THREE.Texture[] = [];
  for (const n of [
    "/work/lynorm-1.webp",
    "/work/cheezious-1.webp",
    "/work/school-1.webp",
    "/services/ui.webp",
    "/work/lead-1.webp",
    "/services/norm-wave.webp",
    "/services/norm-node.webp",
    "/services/norm-run.webp",
    "/services/dish-1.webp",
    "/services/dish-2.webp",
    "/services/dish-3.webp",
    "/services/fees.webp",
    "/services/aa.webp",
    "/services/button.webp",
    "/services/video.webp",
    "/services/ads.webp",
    "/services/clip.webp",
    "/services/ad.webp",
  ]) {
    pics.push(await load(n));
    await breathe();
  }
  const [
    lynorm,
    burger,
    school,
    ui,
    lead,
    robot,
    node,
    run,
    d1,
    d2,
    d3,
    fees,
    aa,
    button,
    video,
    ads,
    clip,
    ad,
  ] = pics;
  // Every picture is shown in the browser of a Mac: the menu bar lies above it, left and right of the camera.
  const screens: THREE.Texture[] = [];
  for (const pic of [lynorm, burger, lead, school, ui, video, ads]) {
    const c = document.createElement("canvas"),
      g = c.getContext("2d")!,
      img = pic.image as CanvasImageSource & { width: number; height: number },
      bar = BAR * 1.25;
    c.width = 1600;
    c.height = 1000;
    // A picture that came in upside down for the graphics chip is turned back here.
    if (!pic.flipY) {
      g.translate(0, 1000);
      g.scale(1, -1);
      g.drawImage(img, 0, 0, 1600, 1000 - bar);
      g.setTransform(1, 0, 0, 1, 0, 0);
    } else g.drawImage(img, 0, bar, 1600, 1000 - bar);
    g.fillStyle = "#14161d";
    g.fillRect(0, 0, 1600, bar);
    g.fillStyle = "#f4f5f8";
    g.textBaseline = "middle";
    g.font = "700 18px system-ui, sans-serif";
    g.save();
    g.translate(26, 5.5);
    g.scale(0.92, 0.92);
    g.fill(new Path2D(APPLE));
    g.restore();
    g.fillText("Safari", 70, bar / 2 + 1);
    g.font = "500 18px system-ui, sans-serif";
    ["File", "Edit", "View", "Window"].forEach((w, i) => g.fillText(w, [142, 190, 240, 298][i], bar / 2 + 1));
    g.textAlign = "right";
    g.fillText("9:41", 1572, bar / 2 + 1);
    g.fillRect(1478, bar / 2 - 5, 22, 11);
    g.fillRect(1502, bar / 2 - 2, 2, 5);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    renderer.initTexture(t);
    screens.push(t);
    pic.dispose();
    await breathe();
  }

  // Everything is built in small steps.
  const blocks = new Map<string, THREE.Group>();
  for (const id of [
    "three",
    "gsap",
    "whatsapp",
    "n8n",
    "python",
    "postgres",
    "premiere",
    "capcut",
    "filmora",
    "googleads",
    "metaads",
    "tiktokads",
  ]) {
    await breathe();
    blocks.set(id, tileBlock(id, true));
  }
  // A MacBook: a thin aluminium body, black keys in a black well, speakers beside them, a large trackpad, and a lid with a black rim.
  const body = new THREE.MeshStandardMaterial({ color: "#dadee5", roughness: 0.33, metalness: 0.3 }),
    dark = new THREE.MeshStandardMaterial({ color: "#191b20", roughness: 0.62 }),
    black = new THREE.MeshStandardMaterial({ color: "#050608", roughness: 0.25 }),
    groove = new THREE.MeshStandardMaterial({ color: "#8d929c", roughness: 0.5 });
  const place = new THREE.Group(),
    lap = new THREE.Group(),
    lid = new THREE.Group();
  scene.add(place);
  place.add(lap);
  const base = new THREE.Mesh(slab(WIDE, DEEP, 0.2, 0.36, 0.045), body);
  base.rotation.x = -Math.PI / 2;
  const lay = (g: THREE.BufferGeometry, m: THREE.Material, px0: number, y: number, z: number) => {
    const o = new THREE.Mesh(g, m);
    o.rotation.x = -Math.PI / 2;
    o.position.set(px0, y, z);
    return o;
  };
  const light = new THREE.MeshBasicMaterial({ color: grounds[0] }),
    tray = lay(new THREE.ShapeGeometry(roundRect(5.06, 2.24, 0.1)), black, 0, 0.203, -0.8);
  // A little of the room colour lies under the keys, like the backlight.
  const under = lay(new THREE.ShapeGeometry(roundRect(4.94, 2.12, 0.08)), light, 0, 0.2045, -0.8);
  const pad = lay(
      new THREE.ShapeGeometry(roundRect(2.72, 1.5, 0.1)),
      new THREE.MeshStandardMaterial({ color: "#d5d9e0", roughness: 0.24, metalness: 0.24 }),
      0,
      0.2035,
      1.26,
    ),
    padRim = lay(new THREE.ShapeGeometry(roundRect(2.745, 1.525, 0.11)), groove, 0, 0.202, 1.26);
  // The keys are one piece, and their letters are printed on one sheet that lies on top of them.
  const UNIT = 4.9 / 14.5,
    deep = 2.1 / 6,
    caps: THREE.BufferGeometry[] = [],
    print = document.createElement("canvas"),
    ink = print.getContext("2d")!,
    dot = 1740 / 4.9;
  print.width = 1740;
  print.height = Math.round(2.1 * dot);
  ink.fillStyle = "#e9ecf2";
  ink.textAlign = "center";
  ink.textBaseline = "middle";
  const cap = (x: number, z: number, w: number, h: number, t: string) => {
    const g = new THREE.ExtrudeGeometry(roundRect(w - 0.035, h - 0.035, 0.045), {
      depth: 0.045,
      bevelEnabled: false,
      curveSegments: 3,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(x - 2.45 + w / 2, 0.205, z - 1.05 + h / 2);
    caps.push(g);
    ink.font = `500 ${t.length === 1 ? 46 : t.length < 4 ? 30 : 23}px system-ui, sans-serif`;
    ink.fillText(t, (x + w / 2) * dot, (z + h / 2) * dot);
  };
  KEYS.forEach((row, j) => {
    let x = 0;
    for (const [t, w] of row) {
      cap(x, j * deep, w * UNIT, deep, t);
      x += w * UNIT;
    }
    // The arrows: four keys of half the height.
    if (j === 5) {
      cap(x, (j + 0.5) * deep, UNIT, deep / 2, "\u2039");
      cap(x + UNIT, j * deep, UNIT, deep / 2, "");
      cap(x + UNIT, (j + 0.5) * deep, UNIT, deep / 2, "");
      cap(x + UNIT * 2, (j + 0.5) * deep, UNIT, deep / 2, "\u203a");
    }
  });
  const keys = new THREE.Mesh(mergeGeometries(caps), dark),
    sheet = new THREE.CanvasTexture(print);
  caps.forEach((g) => g.dispose());
  keys.position.z = -0.8;
  sheet.colorSpace = THREE.SRGBColorSpace;
  sheet.anisotropy = 8;
  const marks = lay(
    new THREE.PlaneGeometry(4.9, 2.1),
    new THREE.MeshBasicMaterial({ map: sheet, transparent: true, depthWrite: false }),
    0,
    0.2525,
    -0.8,
  );
  await breathe();
  const m4 = new THREE.Matrix4(),
    holes = new THREE.InstancedMesh(
      new THREE.CircleGeometry(0.013, 6),
      new THREE.MeshBasicMaterial({ color: "#6b707b" }),
      2 * 6 * 32,
    ),
    flat = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  for (let i = 0; i < 384; i++)
    holes.setMatrixAt(
      i,
      m4
        .makeTranslation(
          (i < 192 ? -1 : 1) * (2.655 + (i % 6) * 0.055),
          0.2035,
          -1.87 + (Math.floor(i / 6) % 32) * 0.068,
        )
        .multiply(flat),
    );
  // The dip in the front edge where a finger lifts the lid, and the sockets on both sides.
  const dip = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(1, 0.07, 0.035)), groove),
    ports = new THREE.Group();
  dip.position.set(0, 0.165, DEEP / 2 + 0.002);
  for (const [s, z, w] of [
    [-1, -1.5, 0.34],
    [-1, -1, 0.17],
    [-1, -0.66, 0.17],
    [-1, -0.32, 0.09],
    [1, -1.5, 0.3],
    [1, -1, 0.17],
    [1, -0.5, 0.42],
  ]) {
    const o = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(w, 0.065, 0.032)), black);
    o.rotation.y = (s * Math.PI) / 2;
    o.position.set(s * (WIDE / 2 + 0.002), 0.1, z);
    ports.add(o);
  }
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 5.2, 14), dark);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, 0.2, -DEEP / 2 + 0.07);
  lap.add(base, tray, under, padRim, pad, keys, marks, holes, dip, ports, hinge, lid);
  lid.position.set(0, 0.235, -DEEP / 2 + 0.1);
  const cover = new THREE.Mesh(slab(WIDE, 4.12, 0.085, 0.3, 0.03), body),
    rim = new THREE.Mesh(face(WIDE - 0.04, 4.08, 0.28), black),
    glass = screenMaterial(screens[0]),
    screen = new THREE.Mesh(face(SW, SH, 0.13), glass);
  cover.position.set(0, 2.06, -0.085);
  rim.position.set(0, 2.06, 0.004);
  screen.position.set(0, 2.1, 0.012);
  const notch = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(0.74, 0.17, 0.05)), black);
  notch.position.set(0, 3.965, 0.016);
  const mark = new THREE.Mesh(
    new THREE.ShapeGeometry(
      new SVGLoader()
        .parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${APPLE}"/></svg>`)
        .paths.flatMap((p) => p.toShapes()),
      20,
    ),
    new THREE.MeshStandardMaterial({
      color: "#f7f8fa",
      roughness: 0.12,
      metalness: 0.3,
      emissive: "#ffffff",
      emissiveIntensity: 0.25,
      side: THREE.DoubleSide,
    }),
  );
  mark.geometry.translate(-12, -12, 0);
  mark.geometry.scale(-0.046, -0.046, 1);
  mark.position.set(0, 2.06, -0.089);
  lid.add(cover, rim, screen, notch, mark);

  // The shadow on the table.
  const soft = document.createElement("canvas");
  soft.width = soft.height = 128;
  const c = soft.getContext("2d")!;
  c.filter = "blur(13px)";
  c.fillRect(30, 34, 68, 60);
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDE * 1.86, DEEP * 2.1),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(soft),
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = -0.5;
  shade.renderOrder = -1;
  lap.add(shade);

  // What comes out of the screen, one show for each service.
  const card = (map: THREE.Texture, w: number, h: number, r = 0.1, edge = "#f1ebe2") => {
    const g = new THREE.Group(),
      front = new THREE.Mesh(
        face(w - 0.02, h - 0.02, r),
        new THREE.MeshBasicMaterial({ map, toneMapped: false }),
      );
    front.position.z = 0.101;
    g.add(
      new THREE.Mesh(
        slab(w, h, 0.1, r, 0.02),
        new THREE.MeshStandardMaterial({ color: edge, roughness: 0.4 }),
      ),
      front,
    );
    return g;
  };
  const paint = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.34 });
  const show = (parts: Part[], step?: Show["step"]): Show => {
    const group = new THREE.Group();
    parts.forEach((p) => group.add(p.o));
    group.position.set(0, 2.1, 0.03);
    lid.add(group);
    return { group, parts, step };
  };

  // 1. LYNORM, the site of his own agency: its robot steps out of the screen, with the logo and the chat.
  const sign = new THREE.Group();
  for (const [color, d] of LYNORM) {
    const g = new THREE.ExtrudeGeometry(
      new SVGLoader()
        .parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`)
        .paths.flatMap((p) => p.toShapes()),
      { depth: 22, bevelEnabled: true, bevelSize: 1, bevelThickness: 1.4, bevelSegments: 3 },
    );
    g.translate(-50, -50, -11);
    g.scale(0.0125, -0.0125, 0.0125);
    g.computeVertexNormals();
    sign.add(
      new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.3, side: THREE.DoubleSide })),
    );
  }
  // He is a sheet of 30 pictures, and he waves: 6 beside each other, 5 below each other.
  robot.repeat.set(1 / 6, 1 / 5);
  const norm = new THREE.Mesh(
    new THREE.PlaneGeometry(3.7, 3.7 * (336 / 320)),
    new THREE.MeshBasicMaterial({ map: robot, transparent: true, alphaTest: 0.02, toneMapped: false }),
  );
  const talk = document.createElement("canvas"),
    tg = talk.getContext("2d")!;
  talk.width = 440;
  talk.height = 250;
  tg.fillStyle = "#fff8ee";
  tg.beginPath();
  tg.roundRect(4, 4, 432, 186, 50);
  tg.fill();
  tg.beginPath();
  tg.moveTo(300, 180);
  tg.lineTo(398, 246);
  tg.lineTo(384, 170);
  tg.fill();
  tg.fillStyle = "#74182a";
  tg.textAlign = "center";
  tg.textBaseline = "middle";
  tg.font = `850 104px ${getComputedStyle(document.body).fontFamily}`;
  tg.fillText("Hi there", 220, 101, 380);
  const hello = new THREE.CanvasTexture(talk);
  hello.colorSpace = THREE.SRGBColorSpace;
  hello.anisotropy = 4;
  const bubble = new THREE.Mesh(
    new THREE.PlaneGeometry(1.76, 1),
    new THREE.MeshBasicMaterial({ map: hello, transparent: true, toneMapped: false }),
  );
  const tile = (id: string) => blocks.get(id)!;
  const site = show(
    [
      { o: norm, from: [0.4, -0.9], to: [0.55, -0.42, 1.75], late: 0.05, still: true },
      { o: bubble, from: [0, 0.6], to: [-1.25, 0.5, 2], rot: [0, 0.1, 0.05], late: 0.42 },
      { o: sign, from: [2, 0.8], to: [2.55, 0.95, 1.15], rot: [0.05, -0.5, 0.05], size: 0.95, late: 0.2 },
      {
        o: card(node, 1.9, 0.676, 0.12, "#7fb0dc"),
        from: [-0.6, 0.9],
        to: [-2.2, 1.6, 1.05],
        rot: [0, 0.2, -0.05],
        late: 0.26,
      },
      {
        o: tile("three"),
        from: [2, -0.5],
        to: [2.75, -0.55, 1.35],
        rot: [-0.1, -0.35, -0.14],
        size: 0.66,
        late: 0.32,
      },
      {
        o: tile("gsap"),
        from: [1.4, -1],
        to: [1.95, -1.5, 1.6],
        rot: [0.1, -0.3, 0.12],
        size: 0.6,
        late: 0.38,
      },
      {
        o: card(run, 1.9, 0.42, 0.08, "#c93312"),
        from: [-0.6, -1],
        to: [-1.75, -1.35, 1.5],
        rot: [0, 0.18, 0.04],
        late: 0.34,
      },
    ],
    (_, time) => {
      // One wave takes two and a half seconds, then he looks at the visitor for a moment.
      const n = Math.min(29, Math.floor((time % 3.7) * 12)),
        row = Math.floor(n / 6);
      robot.offset.set((n % 6) / 6, (robot.flipY ? 4 - row : row) / 5);
    },
  );

  // 2. The dishes of the menu.
  const menu = show([
    { o: card(d1, 1.36, 1.71), from: [-1.7, -0.5], to: [-2.35, -0.65, 1.05], rot: [0, 0.3, 0.09], late: 0 },
    {
      o: card(d2, 1.6, 2.01),
      from: [0, -0.5],
      to: [-0.35, -0.75, 1.85],
      rot: [-0.05, 0.12, -0.05],
      late: 0.14,
    },
    { o: card(d3, 1.36, 1.71), from: [1.8, 0], to: [2.55, 0.35, 1.2], rot: [0, -0.26, -0.1], late: 0.26 },
  ]);

  await breathe();
  // 3. The bars of the real chart grow out of the glass, and the card for the fees lifts off.
  const at = (px: number, py: number): [number, number] => [
      (px / 1280 - 0.5) * SW,
      (0.5 - (BAR + py * (1 - BAR / 800)) / 800) * SH,
    ],
    blue = paint("#2f59d8"),
    gold = paint("#e09400"),
    green = paint("#2c8a34");
  const box = (
    x0: number,
    y0: number,
    w: number,
    h: number,
    deep: number,
    m: THREE.Material,
    late: number,
  ): Part => {
    const [bx, by] = at(x0 + w / 2, y0 + h / 2),
      g = new THREE.BoxGeometry((w / 1280) * SW, ((h * (1 - BAR / 800)) / 800) * SH, 1);
    g.translate(0, 0, 0.5);
    const o = new THREE.Mesh(g, m);
    o.userData.deep = deep;
    return { o, from: [bx, by], to: [bx, by, 0], late, still: true };
  };
  const bars: [string, number, number][] = [
    ["B", 136, 590],
    ["G", 162, 632],
    ["B", 263, 595],
    ["G", 289, 647],
    ["B", 390, 654],
    ["G", 416, 639],
    ["B", 517, 680],
    ["G", 543, 656],
    ["B", 644, 606],
    ["G", 670, 642],
    ["B", 771, 588],
    ["G", 797, 645],
    ["B", 898, 583],
    ["G", 924, 637],
    ["B", 1025, 579],
    ["G", 1051, 646],
    ["B", 1152, 610],
    ["G", 1178, 644],
  ];
  const chart = show([
    ...bars.map(([k, bx, top], i) =>
      box(bx, top, 24, 796 - top, 0.35 + ((796 - top) / 216) * 1.15, k === "B" ? blue : gold, i * 0.022),
    ),
    box(313, 182, 374, 36, 0.8, blue, 0.1),
    box(442, 226, 245, 36, 0.62, gold, 0.14),
    box(382, 270, 60, 36, 0.46, gold, 0.18),
    box(313, 314, 69, 36, 1, green, 0.22),
    {
      o: card(fees, 1.62, 1.9, 0.08, "#1d3d91"),
      from: [at(1090, 274)[0], at(1090, 274)[1]],
      to: [2.55, 0.8, 1.35],
      rot: [0, -0.24, -0.04],
      late: 0.3,
    },
  ]);

  // 4. The parts of a design: colours, type, a button, and the hand that moves them.
  const chip = (color: string) => new THREE.Mesh(slab(0.72, 0.72, 0.3, 0.16, 0.05), paint(color));
  const blade = new THREE.Shape(
    [
      [0, 0],
      [1, -0.39],
      [0.56, -0.56],
      [0.39, -1],
    ].map(([a, b]) => new THREE.Vector2(a, b)),
  );
  const arrow = new THREE.Mesh(
    new THREE.ExtrudeGeometry(blade, {
      depth: 0.12,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 3,
    }),
    paint("#f1ebe2"),
  );
  const design = show(
    [
      { o: chip("#ff6b2c"), from: [2, 1], to: [2.95, 1.35, 0.9], rot: [0.1, -0.3, 0.1], late: 0 },
      { o: chip("#1c2750"), from: [2, 0.7], to: [2.75, 0.4, 1.25], rot: [-0.1, -0.3, -0.12], late: 0.07 },
      { o: chip("#ffc83d"), from: [2, 0.4], to: [3.05, -0.5, 1], rot: [0.1, -0.35, 0.14], late: 0.14 },
      {
        o: card(aa, 1.35, 1.35, 0.2),
        from: [-2, 0],
        to: [-2.55, 0.75, 1.1],
        rot: [0.05, 0.3, 0.08],
        late: 0.1,
      },
      {
        o: card(button, 2.3, 0.72, 0.14, "#c44a14"),
        from: [-0.8, -0.6],
        to: [-0.75, -0.85, 1.7],
        rot: [0, 0.12, -0.03],
        late: 0.2,
      },
      { o: arrow, from: [0, -1], to: [0.15, -0.95, 2.1], rot: [0, 0.1, 0], size: 0.62, late: 0.36 },
    ],
    (k, time) => {
      arrow.position.x += Math.sin(time * 1.1) * 0.16 * k;
      arrow.position.y += Math.cos(time * 0.9) * 0.1 * k;
    },
  );

  await breathe();
  // 5. A workflow: a message comes in, travels from tool to tool, and stops at a person's yes.
  const yes = new THREE.Group();
  const tickShape = new THREE.Shape(
    [
      [-0.27, 0.02],
      [-0.17, 0.12],
      [-0.06, 0.01],
      [0.17, 0.24],
      [0.27, 0.14],
      [-0.06, -0.19],
    ].map(([a, b]) => new THREE.Vector2(a, b - 0.02)),
  );
  const tick = new THREE.Mesh(
    new THREE.ExtrudeGeometry(tickShape, { depth: 0.08, bevelEnabled: false }),
    dark,
  );
  tick.position.z = 0.28;
  yes.add(new THREE.Mesh(slab(1, 1, 0.3, 0.24, 0.06), paint("#ff6b2c")), tick);
  const stops: [number, number, number][] = [
    [-2.75, 0.55, 1.25],
    [-1.4, -0.75, 1.5],
    [0, 0.45, 1.55],
    [1.4, -0.75, 1.5],
    [2.75, 0.45, 1.25],
  ];
  const line = new THREE.CatmullRomCurve3(
      stops.map((s) => new THREE.Vector3(...s)),
      false,
      "catmullrom",
      0.35,
    ),
    tube = new THREE.Mesh(new THREE.TubeGeometry(line, 90, 0.045, 8), paint("#f1ebe2")),
    count = tube.geometry.index!.count;
  const pulses = [0, 1, 2].map(
    () =>
      new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 16, 12),
        new THREE.MeshBasicMaterial({ color: "#ffc83d" }),
      ),
  );
  const flow = show(
    [tile("whatsapp"), tile("n8n"), tile("python"), tile("postgres"), yes].map((o, i): Part => ({
      o,
      from: [stops[i][0] * 0.6, stops[i][1] * 0.6],
      to: stops[i],
      rot: [0.04, 0.12 - i * 0.06, i % 2 ? 0.06 : -0.06],
      size: i === 4 ? 0.95 : 0.88,
      late: i * 0.08,
    })),
    (k, time) => {
      tube.geometry.setDrawRange(0, Math.floor((count * Math.max(0, k * 1.6 - 0.6)) / 6) * 6);
      pulses.forEach((p, i) => {
        const t = (time * 0.17 + i / 3) % 1;
        p.visible = k > 0.95;
        line.getPointAt(t, p.position);
        p.scale.setScalar(Math.min(1, t * 12, (1 - t) * 12));
      });
      const hit = Math.max(0, Math.sin(time * 0.17 * 3 * Math.PI * 2)) ** 8;
      yes.scale.multiplyScalar(1 + hit * 0.08);
    },
  );
  flow.group.add(tube, ...pulses);
  await breathe();
  // 6. A film: the clapperboard claps, and the clip floats beside the three editors.
  const board = document.createElement("canvas"),
    bg = board.getContext("2d")!;
  board.width = 760;
  board.height = 440;
  bg.fillStyle = "#12151e";
  bg.fillRect(0, 0, 760, 440);
  bg.fillStyle = "#f1ebe2";
  bg.fillRect(40, 208, 680, 5);
  bg.fillRect(377, 213, 5, 190);
  bg.textBaseline = "middle";
  const family = getComputedStyle(document.body).fontFamily;
  bg.font = `850 92px ${family}`;
  bg.fillText("Your film", 44, 116, 660);
  bg.font = `700 34px ${family}`;
  bg.fillText("Cut by", 44, 262);
  bg.fillText("Sound", 412, 262);
  bg.font = `850 64px ${family}`;
  bg.fillText("Ahsan", 44, 340);
  bg.fillText("On", 412, 340);
  const stripes = document.createElement("canvas"),
    sg = stripes.getContext("2d")!;
  stripes.width = 760;
  stripes.height = 96;
  sg.fillStyle = "#12151e";
  sg.fillRect(0, 0, 760, 96);
  sg.fillStyle = "#f1ebe2";
  for (let x = -60; x < 800; x += 152) {
    sg.beginPath();
    sg.moveTo(x, 96);
    sg.lineTo(x + 76, 96);
    sg.lineTo(x + 136, 0);
    sg.lineTo(x + 60, 0);
    sg.fill();
  }
  const printed = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    pics.push(t);
    return t;
  };
  const clapper = new THREE.Group(),
    arm = new THREE.Group(),
    stripe = printed(stripes),
    stick = card(stripe, 2.2, 0.28, 0.04, "#12151e"),
    under2 = card(stripe, 2.2, 0.28, 0.04, "#12151e"),
    slate = card(printed(board), 2.2, 1.27, 0.06, "#12151e");
  under2.position.y = 0.76;
  stick.position.set(1.1, 0.15, 0);
  arm.position.set(-1.1, 0.9, 0);
  arm.add(stick);
  clapper.add(slate, under2, arm);
  const playShape = new THREE.Shape(
      [
        [-0.15, -0.2],
        [0.22, 0],
        [-0.15, 0.2],
      ].map(([a, b]) => new THREE.Vector2(a, b)),
    ),
    play = new THREE.Mesh(
      new THREE.ExtrudeGeometry(playShape, {
        depth: 0.08,
        bevelEnabled: true,
        bevelSize: 0.04,
        bevelThickness: 0.04,
        bevelSegments: 3,
      }),
      paint("#ff6b2c"),
    ),
    reel = card(clip, 2.4, 1.35, 0.1, "#12151e");
  play.position.set(0.78, -0.34, 0.16);
  reel.add(play);
  const film = show(
    [
      { o: clapper, from: [-0.8, -0.4], to: [-1.75, -0.62, 1.75], rot: [-0.04, 0.24, 0.07], late: 0.06 },
      { o: reel, from: [1, 0.5], to: [1.75, 0.95, 1.05], rot: [0.03, -0.26, -0.05], late: 0.16 },
      {
        o: tile("premiere"),
        from: [0.4, -0.6],
        to: [0.75, -0.85, 1.9],
        rot: [-0.05, -0.1, 0.06],
        size: 0.8,
        late: 0.24,
      },
      {
        o: tile("capcut"),
        from: [1.2, -0.6],
        to: [1.95, -0.75, 1.5],
        rot: [0.05, -0.3, -0.1],
        size: 0.72,
        late: 0.3,
      },
      {
        o: tile("filmora"),
        from: [2, -0.4],
        to: [2.95, -0.45, 1.1],
        rot: [-0.05, -0.4, 0.1],
        size: 0.66,
        late: 0.36,
      },
    ],
    (k, time) => {
      // The arm opens slowly, stands for a moment, and falls.
      const t = (time % 3.4) / 3.4;
      arm.rotation.z = k * 0.5 * (t < 0.55 ? smooth(t / 0.3) : Math.max(0, 1 - ((t - 0.55) / 0.045) ** 2));
      play.scale.setScalar(1 + Math.max(0, Math.sin(time * 2.4)) ** 6 * 0.16);
    },
  );

  // 7. A megaphone calls, and the ad stands beside the places where it runs.
  const horn = new THREE.Group(),
    turned = (g: THREE.BufferGeometry, x: number, color: string, side: THREE.Side = THREE.FrontSide) => {
      g.rotateZ(Math.PI / 2);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.32, side }));
      m.position.x = x;
      return m;
    };
  const bell = turned(
      new THREE.CylinderGeometry(0.2, 0.72, 1.15, 40, 1, true),
      0.35,
      "#ff6b2c",
      THREE.DoubleSide,
    ),
    lip = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.055, 12, 48), paint("#f1ebe2")),
    grip = new THREE.Mesh(slab(0.24, 0.62, 0.22, 0.09, 0.03), paint("#1c2750"));
  lip.rotation.y = Math.PI / 2;
  lip.position.x = 0.93;
  grip.position.set(-0.36, -0.45, -0.11);
  grip.rotation.z = -0.16;
  horn.add(
    bell,
    lip,
    turned(new THREE.CylinderGeometry(0.21, 0.24, 0.5, 32), -0.42, "#1c2750"),
    turned(new THREE.SphereGeometry(0.13, 20, 14), 0.62, "#ffc83d"),
    grip,
  );
  const calls = [0, 1, 2].map(() => {
    const o = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.05, 8, 30, 1.1),
      new THREE.MeshStandardMaterial({ color: "#a83c0c", roughness: 0.4, transparent: true }),
    );
    o.rotation.z = -0.55;
    horn.add(o);
    return o;
  });
  const reach = show(
    [
      { o: horn, from: [-1, -0.2], to: [-2.35, -0.1, 1.7], rot: [0.12, 0.35, 0.3], late: 0.05 },
      {
        o: card(ad, 1.2, 2.13, 0.14, "#0d1019"),
        from: [0.6, -0.3],
        to: [0.55, -0.42, 1.75],
        rot: [0, -0.1, -0.05],
        late: 0.16,
      },
      {
        o: tile("googleads"),
        from: [1.4, 0.8],
        to: [2.1, 1.1, 1.15],
        rot: [0.08, -0.3, -0.08],
        size: 0.82,
        late: 0.22,
      },
      {
        o: tile("metaads"),
        from: [1.6, 0],
        to: [2.75, 0.05, 1.25],
        rot: [-0.04, -0.36, 0.1],
        size: 0.82,
        late: 0.28,
      },
      {
        o: tile("tiktokads"),
        from: [1.2, -0.8],
        to: [1.95, -0.98, 1.6],
        rot: [-0.1, -0.24, -0.06],
        size: 0.82,
        late: 0.34,
      },
    ],
    (k, time) => {
      calls.forEach((o, i) => {
        const t = (time * 0.55 + i / 3) % 1;
        o.position.x = 0.55 + t * 0.5;
        o.scale.setScalar((0.55 + t * 0.75) * k + 0.001);
        o.material.opacity = Math.min(1, t * 5, (1 - t) * 2.2) * k;
      });
      horn.rotation.z += Math.sin(time * 9) * 0.018 * k;
    },
  );
  const shows = [site, menu, flow, chart, design, film, reach],
    tones = grounds.map((g) => new THREE.Color(g)),
    ray = new THREE.Raycaster();
  // Every show is drawn once, small and unseen, one in each frame. Without this the page stops for a moment when a show is first needed.
  renderer.setSize(64, 40, false);
  await renderer.compileAsync(scene, camera);
  shows.forEach((o) => {
    o.group.visible = false;
  });
  renderer.render(scene, camera);
  await breathe();
  for (const s of shows) {
    shows.forEach((o) => {
      o.group.visible = o === s;
    });
    s.group.traverse((o) => {
      o.frustumCulled = false;
    });
    glass.uniforms.a.value = screens[shows.indexOf(s)];
    renderer.render(scene, camera);
    await breathe();
  }

  let nx = 0,
    ny = 0,
    half = 5,
    tall = false,
    fit = 1,
    px = 0,
    py = 0,
    shown = -1;
  const rests = [-0.36, -0.24, -0.3, -0.4, -0.26, -0.3, -0.34];
  return {
    size(w, h, dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      half = 5 * camera.aspect;
      tall = camera.aspect < 1;
      // Beside the words on a wide screen, above them on a tall one.
      fit = tall ? Math.min((half * 1.42) / WIDE, 0.92) : Math.min((half * 0.9) / WIDE, 1.14);
      px = tall ? 0 : half * 0.4;
      py = tall ? 0.15 : -2.3 * (fit / 1.14) - 0.1;
    },
    draw(dt, time) {
      const { at: a, open, rise } = input,
        i = Math.min(shows.length - 1, Math.floor(a)),
        t = a - i,
        now = t > 0.5 ? i + 1 : i,
        k = Math.min(1, dt * 5);
      nx += (input.nx - nx) * k;
      ny += (input.ny - ny) * k;
      // From one service to the next the laptop makes one full turn, and the picture changes while its back is to the visitor.
      const rest = rests[i] + ((rests[i + 1] ?? rests[i]) - rests[i]) * t,
        lift = Math.sin(t * Math.PI);
      const middle = tall ? 0 : px,
        side = 1 - smooth(open * 1.5 - 0.25);
      place.position.set(
        middle * (1 - side) + 0 * side,
        py - (1 - smooth(rise)) * 5 + side * (tall ? -0.6 : 0.5) + lift * 0.35 + Math.sin(time * 0.8) * 0.05,
        -lift * 2.2,
      );
      place.scale.setScalar(fit);
      place.rotation.x = 0.27 + ny * 0.12 + side * 0.16;
      lap.rotation.y =
        (rest + nx * 0.22 + input.turn) * (tall ? 0.72 : 1) + (i + t) * Math.PI * 2 - side * Math.PI * 0.93;
      lid.rotation.x = Math.PI / 2 - 0.02 - smooth(open) * (Math.PI / 2 + 0.2);
      if (now !== shown) {
        shown = now;
        glass.uniforms.a.value = glass.uniforms.b.value = screens[now];
        light.color.copy(tones[now]).lerp(new THREE.Color("#ffffff"), 0.35);
      }
      glass.uniforms.power.value = smooth(open * 2 - 0.5) * (1 - Math.max(0, 1 - Math.abs(a - 2)) * 0.5);
      tray.visible = under.visible = keys.visible = marks.visible = open > 0.01;
      shows.forEach((s, n) => {
        const out = Math.max(0, 1 - Math.abs(a - n) / 0.36) * smooth(open * 2.6 - 1.6) * input.pop;
        s.group.visible = out > 0.001;
        if (!s.group.visible) return;
        for (const [m, p] of s.parts.entries()) {
          const q = Math.min(1, Math.max(0, out * 1.5 - (p.late ?? 0) * 1.25)),
            e = q ? back(q) : 0,
            float = p.still ? 0 : Math.sin(time * 0.9 + m * 1.7) * 0.05 * q,
            r = p.rot ?? [0, 0, 0];
          p.o.visible = q > 0;
          if (p.o.userData.deep) {
            p.o.position.set(p.to[0], p.to[1], 0);
            p.o.scale.z = Math.max(0.001, e * p.o.userData.deep);
            continue;
          }
          p.o.position.set(
            p.from[0] + (p.to[0] - p.from[0]) * e,
            p.from[1] + (p.to[1] - p.from[1]) * e + float,
            p.to[2] * e + 0.02,
          );
          p.o.rotation.set(
            r[0] * e + float,
            r[1] * e + (p.still ? 0 : nx * 0.25) + (1 - q) * (p.still ? 0 : 2.4),
            r[2] * e,
          );
          p.o.scale.setScalar((p.size ?? 1) * (0.25 + 0.75 * e));
        }
        s.step?.(out, time);
      });
      renderer.render(scene, camera);
    },
    pick(mx, my) {
      ray.setFromCamera(new THREE.Vector2(mx, my), camera);
      return ray.intersectObjects([base, cover], false).length > 0;
    },
    end() {
      [sheet, hello, ...pics, ...screens].forEach((s) => s.dispose());
      clear(scene, renderer);
    },
  };
}
