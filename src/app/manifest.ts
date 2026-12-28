import type { MetadataRoute } from "next";
import { site } from "@/data/site";
import { me } from "@/data/me";

/** Name, colours and icons for a visitor who puts the site on the home screen. */
export const dynamic = "force-static";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: me.title,
    short_name: site.name,
    description: me.description,
    start_url: "/",
    display: "browser",
    background_color: "#0d1019",
    theme_color: "#0d1019",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
