import type { MetadataRoute } from "next";
import { site } from "@/data/site";
import { changed, map } from "@/data/seo";

export const dynamic = "force-static";
/** The pages come from `map` in data/seo.ts, so a new project or service is added by itself. */
export default function sitemap(): MetadataRoute.Sitemap {
  return map.map(({ path, images }) => ({
    url: site.url + path,
    lastModified: changed,
    ...(images.length && { images: images.map((i) => site.url + i) }),
  }));
}
