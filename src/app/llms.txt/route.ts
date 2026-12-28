import { site } from "@/data/site";
import { faq } from "@/data/faq";
import { me } from "@/data/me";
import { offers } from "@/data/offers";
import { path } from "@/data/path";
import { services } from "@/data/services";
import { steps } from "@/data/steps";
import tiles from "@/data/tiles.json";
import { tools } from "@/data/tools";
import { work } from "@/data/work";

export const dynamic = "force-static";

const questions = [...faq, ...offers.flatMap((o) => o.faq)];
const skills = tiles.filter((t) => tools[t.id]);

/** A short plain text version of the site for AI assistants. It is written from the same data as the pages. */
export function GET() {
  const text = `# ${site.fullName}

> ${me.description}

- Role: ${me.role}
- Place: ${site.city}, ${site.country}. The work is remote.
- Email: ${site.email}
- WhatsApp: ${site.whatsapp.label}
- GitHub: ${site.github}
- Contact page: ${site.url}/contact/
- CV: ${site.url}${site.cv}

## About him, in his own words

${path.map((p) => `- ${p.t}: ${p.d}`).join("\n")}

## Services

${offers.map((o) => `- [${o.name}](${site.url}/${o.slug}/): ${o.description}`).join("\n")}
${services.map((s) => `- ${s.word}: ${s.d}`).join("\n")}

## Projects

${work.map((p) => `- [${p.name}](${site.url}/work/${p.slug}/): ${p.kind}. ${p.line} State: ${p.state}. Built with ${p.tools.join(", ")}.${p.live ? ` Live: ${p.live}` : ""}`).join("\n")}

## How a project runs, in his own words

${steps.map((s, i) => `${i + 1}. ${s.t}: ${s.d}`).join("\n")}

## Tools he works with

${skills.map((t) => `- ${t.name}: ${tools[t.id].what} Why he uses it: "${tools[t.id].why}"`).join("\n")}

## Questions

${questions.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n")}
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
