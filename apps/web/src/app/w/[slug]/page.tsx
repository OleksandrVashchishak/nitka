import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { renderWebsiteTemplate } from "@/components/website-templates";
import { knownWeddingDate } from "@/lib/known-wedding-date";
import { getPublicWebsite } from "@/lib/website-api";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const site = await getPublicWebsite(slug);
    return {
      title: site.content.headline,
      description:
        site.content.shareDescription ||
        `${site.content.subheadline} · ${site.content.dateLabel}`,
      // Сайти пар не індексуємо: там імена, дата й місце весілля — це для гостей за посиланням, не для пошуку.
      // follow лишаємо, щоб Google ходив за посиланням «Зроблено з любовʼю у fata.studio».
      robots: { index: false, follow: true },
    };
  } catch {
    return { title: "Весільний сайт", robots: { index: false } };
  }
}

export default async function PublicWeddingWebsitePage({ params }: Props) {
  const { slug } = await params;
  let site;
  try {
    site = await getPublicWebsite(slug);
  } catch {
    notFound();
  }

  return (
    <main>
      {renderWebsiteTemplate(site.templateId, site.content, {
        weddingDate: knownWeddingDate(site.wedding),
      })}
    </main>
  );
}
