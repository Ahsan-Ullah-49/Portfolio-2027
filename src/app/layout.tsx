import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { site } from "@/data/site";
import { me } from "@/data/me";
import { base, ld, meta } from "@/data/seo";
import { Shell } from "@/ui/Shell";
// The order counts: `screens.css` holds the changes for phones, tablets and reduced motion, and comes last.
import "./styles/base.css";
import "./styles/menu.css";
import "./styles/pages-change.css";
import "./styles/hero.css";
import "./styles/work.css";
import "./styles/services.css";
import "./styles/toolbox.css";
import "./styles/steps.css";
import "./styles/about.css";
import "./styles/service-page.css";
import "./styles/robot.css";
import "./styles/games.css";
import "./styles/call.css";
import "./styles/footer.css";
import "./styles/project-page.css";
import "./styles/contact.css";
import "./styles/screens.css";

/** One family for everything: its letters can be wide for a headline and normal for reading. */
const mona = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--mona" });

export const metadata: Metadata = {
  ...meta({ description: me.description, path: "/" }),
  metadataBase: new URL(site.url),
  authors: [{ name: site.fullName, url: site.url }],
  creator: site.fullName,
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
};
export const viewport: Viewport = { themeColor: "#0d1019" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={mona.variable} suppressHydrationWarning>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={ld(...base)} />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
