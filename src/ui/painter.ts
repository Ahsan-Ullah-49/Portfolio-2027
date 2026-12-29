import type { Painter } from "./tiles3d";

export const tileSrc = (id: string) => `/tiles/${id}.webp`;
/** For a small `<img>`: 208 pixels wide and without loss. Some graphics cards break the larger pictures into blocks when they shrink them. */
export const tileSmall = (id: string) => `/tiles/small/${id}.webp`;

/** Real 3D needs a graphics chip. Without one the same tiles are drawn from sharp pictures. */
export function hasGraphics() {
  const asked = new URLSearchParams(location.search).get("view");
  if (asked) return asked === "live";
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return !/swiftshader|llvmpipe|basic render|software/i.test(name);
}

export function flatPainter(
  canvas: HTMLCanvasElement,
  ids: string[],
  shadow: number,
  onReady: () => void,
): Painter {
  const ctx = canvas.getContext("2d")!,
    pics = new Map<string, HTMLImageElement>();
  for (const id of ids) {
    const im = new Image();
    im.onload = onReady;
    im.src = tileSrc(id);
    pics.set(id, im);
  }
  const dark = document.createElement("canvas");
  dark.width = dark.height = 128;
  const g = dark.getContext("2d")!;
  g.filter = "blur(11px)";
  g.fillStyle = "#000";
  g.beginPath();
  g.roundRect(30, 30, 68, 68, 16);
  g.fill();
  let k = 1;
  return {
    size(w, h, dpr) {
      k = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    },
    draw(poses) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const put = (im: CanvasImageSource, x: number, y: number, a: number, s: number, sx = 1, sy = 1) => {
        const c = Math.cos(a) * k,
          n = Math.sin(a) * k;
        ctx.setTransform(c * sx, n * sx, -n * sy, c * sy, x * k, y * k);
        ctx.drawImage(im, -s / 2, -s / 2, s, s);
      };
      if (shadow) {
        ctx.globalAlpha = shadow;
        for (const p of poses)
          if (p.show > 0.002) put(dark, p.x + p.size * 0.1, p.y + p.size * 0.13, p.a, p.size * 1.9 * p.show);
        ctx.globalAlpha = 1;
      }
      for (const p of poses) {
        const im = pics.get(p.id);
        // The picture has a margin of its own: the block fills 1 / 1.3 of it.
        if (im?.complete && im.naturalWidth && p.show > 0.002)
          put(im, p.x, p.y, p.a, p.size * 1.3 * p.show, Math.cos(p.ry), Math.cos(p.rx));
      }
    },
    end() {
      pics.clear();
    },
  };
}
