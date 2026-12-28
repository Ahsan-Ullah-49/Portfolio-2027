import { offers } from "@/data/offers";
import { ld, meta, offerLd } from "@/data/seo";
import { shotSrc, work } from "@/data/work";
import { Questions } from "./About";
import { Footer } from "./Foot";
import { Button, Go } from "./Shell";
import { Tools } from "./Work";

const find = (slug: string) => offers.find((o) => o.slug === slug)!;
export const offerMeta = (slug: string) => {
  const o = find(slug);
  return meta({ title: o.title, description: o.description, path: `/${slug}/` });
};

/** One service, explained: what you get, projects that show it, the tools, and questions. */
export function OfferPage({ slug }: { slug: string }) {
  const o = find(slug),
    other = offers[(offers.indexOf(o) + 1) % offers.length];
  return (
    <main className="case offer">
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(...offerLd(o))} />
      <div className="upper">
        <header className="case-top">
          <h1 data-rise>{o.h1}</h1>
          <p className="lead">{o.lead}</p>
          <Button href="/contact/">Hire me</Button>
        </header>
        <div className="case-text">
          <section>
            <h2>What I can do</h2>
            <dl className="offer-parts">
              {o.parts.map((x) => (
                <div key={x.t}>
                  <dt>{x.t}</dt>
                  <dd>{x.d}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        {o.work.length > 0 && (
          <section className="offer-work">
            <h2>Projects that show it</h2>
            <div>
              {o.work
                .map((s) => work.find((p) => p.slug === s)!)
                .map((p) => (
                  <Go key={p.slug} href={`/work/${p.slug}/`}>
                    <img
                      src={shotSrc(p.shots[0])}
                      width={1440}
                      height={900}
                      alt={`A screen of ${p.name}`}
                      loading="lazy"
                    />
                    <b>{p.name}</b>
                    <span>{p.line}</span>
                  </Go>
                ))}
            </div>
          </section>
        )}
        <div className="case-text">
          <section>
            <h2>What I use</h2>
            <div>
              <Tools ids={o.tools} />
              <p className="offer-why">
                <Go href="/#stack">See what each tool does</Go>
              </p>
            </div>
          </section>
        </div>
        <Questions list={o.faq} title="Questions" />
        <Go className="next" href={`/${other.slug}/`}>
          <span>
            <small>I also do</small>
            <b>{other.name}</b>
          </span>
        </Go>
      </div>
      <Footer />
    </main>
  );
}
