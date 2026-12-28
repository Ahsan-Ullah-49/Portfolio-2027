import { caseLd, ld } from "@/data/seo";
import { shotSrc, work } from "@/data/work";
import { Footer } from "./Foot";
import { Button, Go } from "./Shell";
import { Tools } from "./Work";

export const caseParams = () => work.map(({ slug }) => ({ slug }));

/** The page of one project. All texts and pictures come from data/work.ts. */
export function CasePage({ slug }: { slug: string }) {
  const at = work.findIndex((w) => w.slug === slug),
    p = work[at],
    next = work[(at + 1) % work.length],
    [first, ...more] = p.shots;
  return (
    <main className="case">
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(...caseLd(p))} />
      <div className="upper">
        <header className="case-top">
          <h1 data-rise>{p.name}</h1>
          <p className="lead">{p.line}</p>
          <dl>
            <div>
              <dt>What</dt>
              <dd>{p.kind}</dd>
            </div>
            <div>
              <dt>State</dt>
              <dd>{p.state}</dd>
            </div>
            <div>
              <dt>Built with</dt>
              <dd>{p.tools.join(", ")}</dd>
            </div>
          </dl>
          {p.live && <Button href={p.live}>Open the live site</Button>}
        </header>
        <figure className="case-shot">
          <img src={shotSrc(first)} width={1440} height={900} alt={`A screen of ${p.name}`} loading="lazy" />
        </figure>
        <div className="case-text">
          <section>
            <h2>The need</h2>
            <p className="lead">{p.need}</p>
          </section>
          <section>
            <h2>What I built</h2>
            <ul>
              {p.built.map((b) => (
                <li key={b}>{b}.</li>
              ))}
            </ul>
            <Tools ids={p.tiles} />
          </section>
          <section>
            <h2>Good to know</h2>
            <p className="lead">{p.proof}</p>
          </section>
        </div>
        <div className={`case-more${p.phone ? " has-phone" : ""}`}>
          {more.map((s, i) => (
            <figure className="case-shot" key={s} data-open>
              <img
                src={shotSrc(s)}
                width={1440}
                height={900}
                alt={`${p.name}, screen ${i + 2}`}
                loading="lazy"
              />
            </figure>
          ))}
          {p.phone && (
            <figure className="case-shot case-phone" data-open>
              <img
                src={shotSrc(p.phone)}
                width={390}
                height={844}
                alt={`${p.name} on a phone`}
                loading="lazy"
              />
            </figure>
          )}
        </div>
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
