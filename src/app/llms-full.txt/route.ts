import { offers } from "@/data/offers";
import { services } from "@/data/services";
import { site } from "@/data/site";
import { work } from "@/data/work";
import { GET as short } from "../llms.txt/route";

export const dynamic = "force-static";

/** The whole site as plain text: the short version, then every service and every project in full. The agent on the site learns from this file. */
export async function GET() {
  const more = [
    ...offers.map(
      (o) =>
        `## Service in full: ${o.name}\n\n${o.lead}\n\n${o.parts.map((p) => `### ${p.t}\n\n${p.d}`).join("\n\n")}`,
    ),
    `## What a client gets\n\n${services.map((s) => `### ${s.word}\n\n${s.t}. ${s.d} ${s.get.join(". ")}.`).join("\n\n")}`,
    ...work.map(
      (p) =>
        `## Project in full: ${p.name}\n\n${p.name} is ${p.kind.toLowerCase()}. ${p.line} State: ${p.state}. Page: ${site.url}/work/${p.slug}/\n\n### Why it was needed\n\n${p.need}\n\n### What he built\n\n${p.built.join(". ")}. ${p.proof} Tools: ${p.tools.join(", ")}.\n\n${p.scenes.map((s) => `### ${s.t}\n\n${s.d}`).join("\n\n")}`,
    ),
  ].join("\n\n");
  return new Response(`${(await short().text()).trim()}\n\n${more}\n`, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
