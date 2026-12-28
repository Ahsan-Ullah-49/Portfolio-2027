import { me } from "@/data/me";
import { homeLd, ld, meta } from "@/data/seo";
import { About } from "@/ui/About";
import { Flow } from "@/ui/Flow";
import { Hero } from "@/ui/Hero";
import { Hire } from "@/ui/Rest";
import { Services } from "@/ui/Services";
import { Footer } from "@/ui/Foot";
import { Toolbox } from "@/ui/Toolbox";
import { Work } from "@/ui/Work";

/** The home page, from the opening to the last call. */
export const metadata = meta({ description: me.description, path: "/" });

export default function Page() {
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(...homeLd)} />
      <div className="upper">
        <Hero />
        <Work />
        <Flow />
        <Services />
        <Toolbox />
        <About />
        <Hire />
      </div>
      <Footer />
    </main>
  );
}
