import { caseLd, ld } from "@/data/seo";
import { shotSrc, work } from "@/data/work";
import { CaseScenes, CaseStage } from "./CaseShow";
import { Footer } from "./Foot";
import { Button, Go } from "./Shell";
import { Tools } from "./Work";

export const caseParams = () => work.map(({ slug }) => ({ slug }));

/** The page of one project. All texts and pictures come from data/work.ts. */
export function CasePage({ slug }: { slug: string }) {
  const at = work.findIndex((w) => w.slug === slug),
    p = work[at],
    next = work[(at + 1) % work.length];
  return (
    <main className="case" style={{ "--light": p.light, "--next": next.light } as React.CSSProperties}>
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(...caseLd(p))} />
      <div className="upper">
        <header className="case-top">
          <h1 data-rise>{p.name}</h1>
          <div className="case-say">
            <p className="lead">{p.line}</p>
            <dl>
              <div>
                <dt>What it is</dt>
                <dd>{p.kind}</dd>
              </div>
              <div>
                <dt>Where it stands</dt>
                <dd>{p.state}</dd>
              </div>
            </dl>
            {p.live && <Button href={p.live}>Open the live site</Button>}
          </div>
          <CaseStage p={p} />
        </header>
        <section className="case-need">
          <h2>Why it was needed</h2>
          <p>{p.need}</p>
        </section>
        <CaseScenes p={p} />
        <section className="case-in">
          <div>
            <h2>What I built</h2>
            <ul>
              {p.built.map((b) => (
                <li key={b}>{b}.</li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Good to know</h2>
            <p>{p.proof}</p>
            <h2>Built with</h2>
            <Tools ids={p.tiles} />
          </div>
        </section>
        <Go className="next" href={`/work/${next.slug}/`}>
          <span>
            <small>Next project</small>
            <b>{next.name}</b>
          </span>
          <img src={shotSrc(next.shots[0])} width={1440} height={900} alt="" loading="lazy" />
        </Go>
      </div>
      <Footer />
    </main>
  );
}
