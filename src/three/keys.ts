import * as THREE from "three";
import tiles from "@/data/tiles.json";

type Tone = "oat" | "navy" | "orange";
/** The keyboard on the desk: one key for every tool, and Enter. Id, width in keys, colour. The long one is for wide screens, the short one keeps the keys large enough for a thumb. */
const long: [string, number, Tone][][] = [
  [
    ["next", 1.75, "navy"],
    ["react", 1, "oat"],
    ["typescript", 1, "oat"],
    ["javascript", 1, "oat"],
    ["three", 2, "orange"],
    ["gsap", 1, "oat"],
    ["tailwind", 1.75, "navy"],
    ["figma", 1, "oat"],
    ["canva", 1, "oat"],
  ],
  [
    ["html", 1, "oat"],
    ["css", 1, "oat"],
    ["node", 1.75, "navy"],
    ["python", 1, "oat"],
    ["postgres", 1, "oat"],
    ["supabase", 1.75, "navy"],
    ["shopify", 1, "oat"],
    ["premiere", 1, "orange"],
    ["capcut", 1, "oat"],
    ["filmora", 1, "oat"],
  ],
  [
    ["n8n", 1.75, "orange"],
    ["actions", 1, "oat"],
    ["github", 1, "oat"],
    ["whatsapp", 1, "navy"],
    ["vercel", 1, "oat"],
    ["googleads", 1, "oat"],
    ["metaads", 1, "oat"],
    ["tiktokads", 1, "oat"],
    ["enter", 2.75, "orange"],
  ],
];
const short: [string, number, Tone][][] = [
  [
    ["next", 1.5, "navy"],
    ["react", 1, "oat"],
    ["typescript", 1, "oat"],
    ["javascript", 1, "oat"],
    ["three", 1, "orange"],
    ["gsap", 1, "oat"],
    ["tailwind", 1, "oat"],
  ],
  [
    ["html", 1, "oat"],
    ["css", 1, "oat"],
    ["node", 1, "oat"],
    ["python", 1, "orange"],
    ["postgres", 1, "oat"],
    ["supabase", 1, "oat"],
    ["shopify", 1.5, "navy"],
  ],
  [
    ["n8n", 1.5, "navy"],
    ["actions", 1, "oat"],
    ["github", 1, "oat"],
    ["whatsapp", 1, "oat"],
    ["vercel", 1, "oat"],
    ["figma", 1, "orange"],
    ["canva", 1, "oat"],
  ],
  [
    ["premiere", 1, "navy"],
    ["capcut", 1, "oat"],
    ["filmora", 1, "oat"],
    ["googleads", 1, "oat"],
    ["metaads", 1, "oat"],
    ["tiktokads", 1, "oat"],
    ["enter", 1.5, "orange"],
  ],
];
const paint: Record<Tone, [string, string]> = {
  oat: ["#efe8dd", "#1c2750"],
  navy: ["#28346b", "#f1ebe2"],
  orange: ["#ff5f1f", "#0d1019"],
};
const P = 1.9,
  COLS = 7,
  ROWS = 4;

function ring(hx: number, hz: number, r: number, y: number) {
  const pts: [number, number][] = [],
    S = 3,
    C = 4;
  const corners = [
    [hx - r, hz - r, 0],
    [-(hx - r), hz - r, 1],
    [-(hx - r), -(hz - r), 2],
    [hx - r, -(hz - r), 3],
  ];
  corners.forEach(([cx, cz, q], n) => {
    for (let i = 0; i <= C; i++) {
      const a = ((q + i / C) * Math.PI) / 2;
      pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
    const last = pts[pts.length - 1],
      next = corners[(n + 1) % 4],
      a = (next[2] * Math.PI) / 2,
      to = [next[0] + Math.cos(a) * r, next[1] + Math.sin(a) * r];
    for (let i = 1; i < S; i++)
      pts.push([last[0] + ((to[0] - last[0]) * i) / S, last[1] + ((to[1] - last[1]) * i) / S]);
  });
  return pts.map(([x, z]) => [x, y, z]);
}
/** A keycap with a hollow top, wider at the foot. */
function cap(units: number) {
  const bx = (units * P - 0.1) / 2,
    bz = (P - 0.1) / 2,
    H = 1.3,
    tx = bx - 0.27,
    tz = bz - 0.26,
    f = 0.13;
  const rings = [ring(bx, bz, 0.16, 0)];
  for (let i = 1; i <= 2; i++) {
    const t = i / 2;
    rings.push(ring(bx + (tx + f - bx) * t, bz + (tz + f - bz) * t, 0.16 + 0.24 * t, (H - f) * t));
  }
  for (let i = 1; i <= 4; i++) {
    const a = ((i / 4) * Math.PI) / 2;
    rings.push(
      ring(tx + f * Math.cos(a), tz + f * Math.cos(a), 0.4 - 0.05 * Math.sin(a), H - f + f * Math.sin(a)),
    );
  }
  for (let i = 1; i <= 4; i++) {
    const s = 1 - i / 4.001;
    rings.push(ring(tx * s, tz * s, 0.35 * s, H - 0.1 * (1 - s * s)));
  }
  const n = rings[0].length,
    pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  for (const r of rings)
    for (const p of r) {
      pos.push(...p);
      uv.push(p[0] / (2 * bx) + 0.5, 0.5 - p[2] / (2 * bz));
    }
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i,
        b = j * n + ((i + 1) % n);
      idx.push(a, a + n, b, b, a + n, b + n);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function makeKeyboard(font: string, wide: boolean) {
  const rows = wide ? long : short,
    WIDE = rows[0].reduce((n, k) => n + k[1], 0);
  const all = rows.flatMap((row, j) => {
    let x = -WIDE / 2;
    return row.map(([id, w, tone]) => {
      const k = {
        id,
        w,
        tone,
        x: (x + w / 2) * P,
        z: (j - (rows.length - 1) / 2) * P,
        down: 0,
        v: 0,
        hold: 0,
        stay: 0,
        hot: 0,
        near: 0,
      };
      x += w;
      return k;
    });
  });
  // One picture holds the logos of all keys. Each key looks at its own part of it.
  const S = 224,
    sheet = document.createElement("canvas");
  sheet.width = S * COLS;
  sheet.height = S * ROWS;
  const c = sheet.getContext("2d")!;
  c.textAlign = "center";
  c.textBaseline = "middle";
  all.forEach((k, i) => {
    const [ground, ink] = paint[k.tone],
      cx = (i % COLS) * S,
      cy = Math.floor(i / COLS) * S;
    c.fillStyle = ground;
    c.fillRect(cx, cy, S, S);
    c.save();
    c.translate(cx + S / 2, cy + S / 2);
    c.scale(1 / k.w, 1);
    c.fillStyle = ink;
    if (k.id === "enter") {
      c.font = `800 52px ${font}`;
      c.fillText("Hire me", 0, 4);
    } else {
      const s = (S * 0.47) / 24;
      c.scale(s, s);
      c.translate(-12, -12);
      c.fill(new Path2D(tiles.find((t) => t.id === k.id)!.path));
    }
    c.restore();
  });
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.36 }),
    glow = { value: new THREE.Color("#ff6b2c") };
  material.onBeforeCompile = (s) => {
    s.uniforms.glow = glow;
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec2 cell; attribute float hot; varying float vHot;",
      )
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>\nvHot = hot; vMapUv = (clamp(uv, 0.02, 0.98) + vec2(cell.x, ${ROWS - 1}.0 - cell.y)) / vec2(${COLS}.0, ${ROWS}.0);`,
      );
    // A pressed key glows from inside, like a backlit switch.
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vHot; uniform vec3 glow;")
      .replace(
        "#include <map_fragment>",
        "#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(glow, vec3(1.0), 0.25), min(1.0, vHot) * 0.8);",
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow * vHot * 0.5;",
      );
  };
  const group = new THREE.Group(),
    at = new THREE.Matrix4();
  const sets = [...new Set(all.map((k) => k.w))].map((w) => {
    const list = all.filter((k) => k.w === w),
      g = cap(w),
      cells = new Float32Array(list.length * 2),
      hot = new THREE.InstancedBufferAttribute(new Float32Array(list.length), 1);
    list.forEach((k, i) => {
      const n = all.indexOf(k);
      cells[i * 2] = n % COLS;
      cells[i * 2 + 1] = Math.floor(n / COLS);
    });
    g.setAttribute("cell", new THREE.InstancedBufferAttribute(cells, 2));
    g.setAttribute("hot", hot.setUsage(THREE.DynamicDrawUsage));
    const mesh = new THREE.InstancedMesh(g, material, list.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    list.forEach((k, i) => mesh.setMatrixAt(i, at.makeTranslation(k.x, 0, k.z)));
    mesh.computeBoundingSphere();
    group.add(mesh);
    return { list, mesh, hot };
  });
  const by = new Map(all.map((k) => [k.id, k]));
  return {
    group,
    width: WIDE * P,
    depth: rows.length * P,
    /** Where a key stands on the board. */
    spot: (id: string) => by.get(id),
    press(id: string, hold = false) {
      const k = by.get(id);
      if (k) {
        k.v -= 13;
        k.hot = 1;
        if (hold) k.hold = 1;
      }
    },
    /** The key of the icon in the air stays down and lit, in the colour of that icon. */
    stay(id: string | null, colour?: THREE.Color) {
      all.forEach((k) => {
        k.stay = k.id === id ? 1 : 0;
      });
      if (colour) glow.value.copy(colour);
    },
    lift() {
      all.forEach((k) => {
        k.hold = 0;
      });
    },
    /** The key under a ray, or null. */
    pick(ray: THREE.Raycaster) {
      const hit = ray.intersectObjects(
        sets.map((s) => s.mesh),
        false,
      )[0];
      return hit ? sets.find((s) => s.mesh === hit.object)!.list[hit.instanceId!].id : null;
    },
    /** `wave` lifts the keys in a line that runs over the board, for the opening. `over` is the key under the pointer. */
    step(dt: number, wave: number, over: string | null) {
      for (const { list, mesh, hot } of sets) {
        list.forEach((k, i) => {
          k.v += ((k.hold || k.stay ? -0.66 : 0) - k.down) * 420 * dt - k.v * 24 * dt;
          k.down = Math.max(-0.82, k.down + k.v * dt);
          k.near += ((over === k.id ? 1 : 0) - k.near) * Math.min(1, dt * 14);
          if (k.stay) k.hot += (0.85 - k.hot) * Math.min(1, dt * 5);
          else if (!k.hold) k.hot *= Math.exp(-dt * 3);
          const w = Math.max(0, 1 - Math.abs(k.x / 8 + k.z / 7 - wave) * 1.6);
          hot.array[i] = Math.max(k.hot, w * 0.5);
          mesh.setMatrixAt(i, at.makeTranslation(k.x, k.down + k.near * 0.22 + w * w * 1.1, k.z));
        });
        mesh.instanceMatrix.needsUpdate = true;
        hot.needsUpdate = true;
      }
    },
  };
}
