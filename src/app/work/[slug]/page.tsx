import { meta } from "@/data/seo";
import { shotSrc, work } from "@/data/work";
import { CasePage, caseParams } from "@/ui/CasePage";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = caseParams;
export const generateMetadata = async ({ params }: Props) => {
  const { slug } = await params,
    p = work.find((w) => w.slug === slug)!;
  return meta({
    title: `${p.name}: ${p.kind}`,
    description: `${p.line} Built by Ahsan Ullah with ${p.tools.slice(0, 3).join(", ")}.`,
    path: `/work/${slug}/`,
    image: shotSrc(p.shots[0]),
  });
};
export default async function Page({ params }: Props) {
  return <CasePage slug={(await params).slug} />;
}
