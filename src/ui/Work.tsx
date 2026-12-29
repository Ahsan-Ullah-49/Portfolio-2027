"use client";
import { useEffect, useRef } from "react";
import { calm } from "@/lib/motion";
import tiles from "@/data/tiles.json";
import { shotSrc, work, type Piece } from "@/data/work";
import { Chain } from "./Chain";
import { hasGraphics, tileSmall } from "./painter";
import { Button, Go } from "./Shell";
import { IN, wallDeep } from "./wallDeep";
import { TURN, wallFlat } from "./wallFlat";

export const Tools = ({ ids }: { ids: string[] }) => (
  <ul className="tools">
    {ids.map((id) => (
      <li key={id}>
        <img src={tileSmall(id)} width={208} height={208} alt="" loading="lazy" />
        {tiles.find((t) => t.id === id)!.name}
      </li>
    ))}
  </ul>
);
const Said = ({ p }: { p: Piece }) => (
  <>
    {/* Shown where the round wall is not: on reduced motion and before the script runs. */}
    <img
      className="wall-flat"
      src={shotSrc(p.shots[0])}
      width={1440}
      height={900}
      alt={`First screen of ${p.name}`}
      loading="lazy"
    />
    <div className="wall-info">
      <div className="wall-name">
        <p className="wall-kind">{p.kind}</p>
        <h3>
          <span>{p.name}</span>
        </h3>
        <Tools ids={p.tiles} />
      </div>
      <div className="wall-what">
        <p>{p.line}</p>
        <div className="wall-act">
          <Button href={`/work/${p.slug}/`} about={p.name}>
            See the project
          </Button>
          {p.live && (
            <Button href={p.live} tone="line" about={p.name}>
              Open the live site
            </Button>
          )}
        </div>
      </div>
    </div>
  </>
);

/** All projects stand on one turning ring. Scrolling flies into it, and the inside becomes a wall of screens. */
export function Work() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current!;
    if (calm()) return;
    return hasGraphics() ? wallDeep(el) : wallFlat(el);
  }, []);

  return (
    <section
      ref={root}
      id="work"
      className="wall"
      style={{ "--in": IN, "--turns": (work.length - 1) * TURN } as React.CSSProperties}
    >
      <div className="wall-stage">
        <canvas className="deep" aria-hidden="true" />
        <div className="ring-head">
          <h2>
            <span>Work</span>{" "}
            <span>
              that <em>runs.</em>
            </span>
          </h2>
          <Chain />
        </div>
        <div className="ring-view">
          <div className="ring">
            {work.map((p) => (
              <Go key={p.slug} href={`/work/${p.slug}/`} className="screen" tabIndex={-1} aria-hidden="true">
                <img src={shotSrc(p.shots[0])} width={1440} height={900} alt="" loading="lazy" />
              </Go>
            ))}
          </div>
        </div>
        <div className="wall-texts">
          {work.map((p) => (
            <article className="wall-text" key={p.slug} style={{ "--light": p.light } as React.CSSProperties}>
              <Said p={p} />
            </article>
          ))}
        </div>
        <div className="wall-tabs">
          {work.map((p) => (
            <button type="button" key={p.slug}>
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
