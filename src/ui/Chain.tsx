import tiles from "@/data/tiles.json";
import { tileSrc } from "./painter";

/** What he does in a project, in order, with the tools of each part. */
const chain: { t: string; ids: string[] }[] = [
  { t: "Design", ids: ["html", "css", "tailwind"] },
  { t: "3D and motion", ids: ["three", "gsap"] },
  { t: "Front end", ids: ["react", "next", "typescript"] },
  { t: "AI agents", ids: ["python", "n8n", "whatsapp"] },
  { t: "Go live", ids: ["github", "vercel"] },
];
export const LINKS = chain.length;
const FILL = 0.74; // the share of a step in which its name fills. In the rest the line runs on to the next one.
const cut = (n: number) => Math.min(1, Math.max(0, n));

/** The line fills while the visitor scrolls. `p` is how many parts are done. The tools stand above the part that is filling. */
export function fillChain(root: HTMLElement, p: number) {
  const on = Math.min(LINKS - 1, Math.floor(p)),
    list = root.querySelector<HTMLElement>(".chain")!;
  [...list.children].forEach((li, i) => {
    (li as HTMLElement).style.setProperty("--f", cut((p - i) / FILL).toFixed(3));
    (li as HTMLElement).style.setProperty("--l", cut((p - i - FILL) / (1 - FILL)).toFixed(3));
    li.classList.toggle("is-on", i === on && p > 0.02);
  });
  // On a phone the row is wider than the screen, so it moves along with the part that is on.
  const room = list.parentElement!.clientWidth,
    wide = list.scrollWidth;
  const x = Math.min(LINKS - 1, Math.max(0, p - 0.35)),
    a = list.children[Math.floor(x)] as HTMLElement,
    b = list.children[Math.min(LINKS - 1, Math.floor(x) + 1)] as HTMLElement;
  const mid = (e: HTMLElement) => e.offsetLeft + e.firstElementChild!.clientWidth / 2,
    at = mid(a) + (mid(b) - mid(a)) * (x % 1);
  list.style.transform = wide > room + 2 ? `translateX(${(room / 2 - at).toFixed(1)}px)` : "";
}

export function Chain() {
  return (
    <div className="chain-row">
      <p>
        From your first idea to a live website, <em>I do every step myself.</em>
      </p>
      <div className="chain-view">
        <ul className="chain">
          {chain.map((s) => (
            <li key={s.t}>
              <b>
                <span>{s.t}</span>
              </b>
              <span className="chain-tools">
                {s.ids.map((id, n) => (
                  <img
                    key={id}
                    src={tileSrc(id)}
                    width={480}
                    height={480}
                    alt={tiles.find((t) => t.id === id)!.name}
                    loading="lazy"
                    style={{ "--n": n, "--turn": n - (s.ids.length - 1) / 2 } as React.CSSProperties}
                  />
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
