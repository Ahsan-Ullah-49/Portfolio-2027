"use client";
import { useEffect, useRef, useState } from "react";
import tiles from "@/data/tiles.json";
import { rooms, tools } from "@/data/tools";
import { usedIn } from "@/data/work";
import { calm } from "@/lib/motion";
import { boxDeep, type Box } from "./boxDeep";
import { boxFlat } from "./boxFlat";
import { fitWidth } from "./fit";
import { hasGraphics, tileSmall } from "./painter";
import { Go } from "./Shell";

/** The tech stack as real things: a heap of icons, a keyboard with a key for each of them, and room to throw them around. */
export function Toolbox() {
  const root = useRef<HTMLElement>(null),
    hire = useRef<HTMLAnchorElement>(null),
    box = useRef<Box | null>(null);
  const [on, setOn] = useState<{ id: string; self: boolean } | null>(null);
  const [deep, setDeep] = useState(false);
  const tool = tiles.find((t) => t.id === on?.id);

  useEffect(() => {
    const el = root.current!,
      canvas = el.querySelector("canvas")!,
      live = !calm() && hasGraphics();
    setDeep(live);
    box.current = live
      ? boxDeep(
          el,
          canvas,
          (id, self) => setOn({ id, self }),
          () => hire.current!.click(),
          () => setOn(null),
        )
      : boxFlat(canvas, (id) => setOn({ id, self: false }));
    return () => {
      box.current?.stop();
      box.current = null;
    };
  }, []);

  useEffect(() => {
    const word = root.current!.querySelector<HTMLElement>(".box-word span")!,
      fit = () => fitWidth(word, word.parentElement!.clientWidth, Math.min(innerHeight * 0.27, 320));
    fit();
    document.fonts.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [on?.id]);

  const used = tool ? usedIn(tool.id).slice(0, 2) : [];
  const pick = (id: string) => {
    setOn({ id, self: false });
    box.current?.choose(id);
  };
  return (
    <section
      ref={root}
      id="stack"
      className={`box${deep ? " is-keys" : ""}`}
      style={tool && ({ "--lamp": rooms[tool.id] } as React.CSSProperties)}
    >
      <div className="box-hold">
        <div className="box-stage">
          <p className={`box-word${tool ? " is-lit" : ""}`} aria-hidden="true">
            <span key={tool?.id ?? "none"}>{tool?.name ?? ""}</span>
          </p>
          <canvas className="tiles" aria-hidden="true" />
          <div className="box-head">
            <h2 data-rise>My tech stack</h2>
          </div>
          <div className="box-say" aria-live={on?.self ? "off" : "polite"}>
            {tool ? (
              <div key={tool.id}>
                <img src={tileSmall(tool.id)} width={208} height={208} alt="" />
                <h3>{tool.name}</h3>
                <p>{tools[tool.id].what}</p>
                <p>
                  <b>Why I use it.</b> {tools[tool.id].why}
                </p>
                {used.length > 0 && (
                  <p>
                    Used in{" "}
                    {used.map((p, i) => (
                      <span key={p.slug}>
                        {i > 0 && (i === used.length - 1 ? " and " : ", ")}
                        <Go href={`/work/${p.slug}/`}>{p.name}</Go>
                      </span>
                    ))}
                    .
                  </p>
                )}
              </div>
            ) : null}
          </div>
          <Go ref={hire} href="/contact/" className="sr" tabIndex={-1} aria-hidden="true">
            Hire me
          </Go>
          {/* For the Tab key and for screen readers. The tool that has the focus is shown. */}
          <ul className="sr" aria-label="Tools">
            {tiles.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  aria-pressed={on?.id === t.id}
                  onFocus={(e) => {
                    if (e.target.matches(":focus-visible")) pick(t.id);
                  }}
                  onClick={() => pick(t.id)}
                >
                  {t.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
