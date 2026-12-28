"use client";
import { useEffect } from "react";
import tiles from "@/data/tiles.json";
import { makeTiles } from "@/ui/tiles3d";

/** Development only: a script opens this page to turn the 3D tiles into pictures. */
export default function Page() {
  useEffect(() => {
    const canvas = document.createElement("canvas"),
      S = 480;
    void makeTiles(canvas, { shadow: 0, ids: tiles.map((d) => d.id) }).then((t) => {
      t.size(S, S, 1);
      (window as unknown as { shoot: unknown }).shoot = (id: string, rx: number, ry: number) => {
        t.draw(
          tiles.map((d) => ({
            id: d.id,
            x: S / 2,
            y: S / 2,
            z: 0,
            size: S / 1.3,
            a: 0,
            rx,
            ry,
            show: d.id === id ? 1 : 0,
          })),
        );
        return canvas.toDataURL("image/png");
      };
    });
  }, []);
  return <p>Tiles</p>;
}
