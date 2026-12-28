import type { Metadata } from "next";
import { site } from "@/data/site";
import { me } from "./me";
import { offers, type Offer } from "./offers";
import { services } from "./services";
import { shotSrc, type Piece, work } from "./work";

/** The day the content last changed. Change it when the text or the projects change. */
export const changed = "2026-12-28";
const at = (path: string) => site.url + path;
const who = { "@id": at("/#person") };

/** Title, description, address and share picture of a page. */
export const meta = ({
  title,
  description,
  path,
  image = "/og.jpg",
}: {
  title?: string;
  description: string;
  path: string;
  image?: string;
}): Metadata => {
  const size = image === "/og.jpg" ? { width: 1200, height: 630 } : { width: 1440, height: 900 },
    name = title ? `${title} | ${site.name}` : me.title;
  return {
    title: { absolute: name },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "en_US",
      url: path,
      title: name,
      description,
      images: [{ url: image, ...size, alt: name }],
    },
    twitter: { card: "summary_large_image", title: name, description, images: [image] },
  };
};

type Node = Record<string, unknown>;
/** The `<` is written as a code, so no text can close the script tag. */
export const ld = (...nodes: Node[]) => ({
  __html: JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c"),
});

const questions = (list: { q: string; a: string }[], path: string): Node => ({
  "@type": "FAQPage",
  "@id": at(`${path}#questions`),
  mainEntity: list.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
});
const trail = (name: string, path: string): Node => ({
  "@type": "BreadcrumbList",
  itemListElement: [
    ["Home", "/"],
    [name, path],
  ].map(([n, p], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: at(p) })),
});

/** On every page: who he is, and whose site this is. */
export const base: Node[] = [
  {
    "@type": "Person",
    "@id": at("/#person"),
    name: site.fullName,
    alternateName: site.name,
    jobTitle: me.role,
    description: me.description,
    url: at("/"),
    image: at("/me/ahsan-laptop.webp"),
    email: site.email,
    sameAs: [site.github, ...site.social.map((s) => s.href)].filter(Boolean),
    address: { "@type": "PostalAddress", addressLocality: site.city, addressCountry: "PK" },
    knowsAbout: [
      "Web development",
      "3D websites",
      "AI automation",
      "Web software",
      "UI/UX design",
      "Video editing",
      "Digital marketing",
      "Next.js",
      "React",
      "Three.js",
      "Python",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "sales",
      telephone: `+${site.whatsapp.number}`,
      email: site.email,
      areaServed: "Worldwide",
    },
  },
  {
    "@type": "WebSite",
    "@id": at("/#site"),
    url: at("/"),
    name: site.name,
    alternateName: site.fullName,
    description: me.description,
    inLanguage: "en",
    publisher: who,
  },
];
export const homeLd: Node[] = [
  {
    "@type": "ProfilePage",
    "@id": at("/#page"),
    url: at("/"),
    name: me.title,
    isPartOf: { "@id": at("/#site") },
    mainEntity: who,
    dateModified: changed,
  },
  ...services.map((s) => ({
    "@type": "Service",
    name: s.word,
    serviceType: s.word,
    description: s.d,
    provider: who,
    areaServed: "Worldwide",
  })),
  {
    "@type": "ItemList",
    name: "Projects",
    itemListElement: work.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: p.name,
      url: at(`/work/${p.slug}/`),
    })),
  },
];
export const caseLd = (p: Piece): Node[] => [
  {
    "@type": "CreativeWork",
    "@id": at(`/work/${p.slug}/#work`),
    name: p.name,
    headline: `${p.name}: ${p.kind}`,
    description: p.line,
    creator: who,
    image: p.shots.map((s) => at(shotSrc(s))),
    keywords: p.tools.join(", "),
    url: at(`/work/${p.slug}/`),
    ...(p.live && { sameAs: p.live }),
  },
  trail(p.name, `/work/${p.slug}/`),
];
export const offerLd = (o: Offer): Node[] => [
  {
    "@type": "Service",
    "@id": at(`/${o.slug}/#service`),
    name: o.name,
    serviceType: o.name,
    description: o.description,
    provider: who,
    areaServed: "Worldwide",
    url: at(`/${o.slug}/`),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: o.name,
      itemListElement: o.parts.map((x) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: x.t, description: x.d },
      })),
    },
  },
  trail(o.name, `/${o.slug}/`),
  questions(o.faq, `/${o.slug}/`),
];
/** The pages for the sitemap, with their pictures. */
export const map = [
  { path: "/", images: ["/me/ahsan-laptop.webp"] },
  ...offers.map((o) => ({ path: `/${o.slug}/`, images: [] as string[] })),
  ...work.map((p) => ({
    path: `/work/${p.slug}/`,
    images: [...p.shots, ...(p.phone ? [p.phone] : [])].map(shotSrc),
  })),
  { path: "/contact/", images: [] as string[] },
];
