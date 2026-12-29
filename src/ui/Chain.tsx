import tiles from "@/data/tiles.json";
import { tileSmall } from "./painter";

/** What he does in a project, in order, with the tools of each part. */
const chain: { t: string; c: string; ids: string[] }[] = [
  { t: "Design", c: "#ff6b2c", ids: ["figma", "html", "css"] },
  { t: "3D and motion", c: "#5fb0ff", ids: ["three", "gsap"] },
  { t: "Front end", c: "#ffc24a", ids: ["react", "next", "typescript"] },
  { t: "AI agents", c: "#3fcf78", ids: ["python", "n8n", "whatsapp"] },
  { t: "Go live", c: "#f1ebe2", ids: ["github", "vercel"] },
];
export const LINKS = chain.length;
const cut = (n: number) => Math.min(1, Math.max(0, n));

/** A cursor paints the strip from left to right. `p` is how many parts are done. The tools jump out of the part that is being painted, and stay. */
export function fillChain(root: HTMLElement, p: number) {
  const on = Math.min(LINKS - 1, Math.floor(p)),
    list = root.querySelector<HTMLElement>(".chain")!,
    hand = root.querySelector<HTMLElement>(".chain-hand")!;
  [...list.children].forEach((li, i) => {
    (li as HTMLElement).style.setProperty("--f", cut(p - i).toFixed(3));
    li.classList.toggle("is-on", i === on && p > 0.04 && p < LINKS);
    li.classList.toggle("is-done", p >= i + 1);
  });
  hand.style.left = `${((p / LINKS) * 100).toFixed(2)}%`;
  hand.style.opacity = p > 0.01 && p < LINKS ? "1" : "0";
  // On a phone the row is wider than the screen, so it moves along with the part that is on.
  const strip = list.parentElement!,
    room = strip.parentElement!.clientWidth,
    wide = list.offsetWidth;
  const x = Math.min(LINKS - 1, Math.max(0, p - 0.35)),
    a = list.children[Math.floor(x)] as HTMLElement,
    b = list.children[Math.min(LINKS - 1, Math.floor(x) + 1)] as HTMLElement;
  const mid = (e: HTMLElement) => e.offsetLeft + e.firstElementChild!.clientWidth / 2,
    at = mid(a) + (mid(b) - mid(a)) * (x % 1);
  strip.style.transform = wide > room + 2 ? `translateX(${(room / 2 - at).toFixed(1)}px)` : "";
}

export function Chain() {
  return (
    <div className="chain-row">
      <p>
        From your first idea to a live website, <em>I do every step myself.</em>
      </p>
      <div className="chain-view">
        <div className="chain-strip">
          <ul className="chain">
            {chain.map((s) => (
              <li key={s.t} style={{ "--c": s.c } as React.CSSProperties}>
                <b>
                  <span>{s.t}</span>
                  <span aria-hidden="true">{s.t}</span>
                </b>
                <span className="chain-tools">
                  {s.ids.map((id, n) => (
                    <img
                      key={id}
                      src={tileSmall(id)}
                      width={208}
                      height={208}
                      alt={tiles.find((t) => t.id === id)!.name}
                      loading="lazy"
                      style={{ "--n": n, "--turn": n - (s.ids.length - 1) / 2 } as React.CSSProperties}
                    />
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <span className="chain-hand" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path
                d="M2 2 21 9.500 12.800 12.800 9.500 21z"
                fill="#ff6b2c"
                stroke="#0d1019"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            Ahsan
          </span>
        </div>
      </div>
    </div>
  );
}
