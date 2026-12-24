import type { MetadataRoute } from "next";
import { getAllModelSlugs } from "@/lib/data";

/**
 * Sitemap for SEO: homepage, methodology, and every model profile page.
 * Model slugs are DB-backed; if the database is unreachable the sitemap
 * still ships the static routes.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://indicbench.iitgn.ac.in";
  const now = new Date();

  let modelEntries: MetadataRoute.Sitemap = [];
  try {
    const slugs = await getAllModelSlugs();
    modelEntries = slugs.map((slug) => ({
      url: `${base}/models/${slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.7,
    }));
  } catch {
    // Database unreachable — ship static routes only.
  }

  return [
    {
      url: base,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${base}/methodology`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...modelEntries,
  ];
}