import type { MetadataRoute } from "next";
import { getAllModelSlugs } from "@/lib/data";

// Generate per-request: the DB is only available at runtime (Docker/compose,
// Vercel env), not necessarily at build time. Prerendering at build would
// silently ship a static-only sitemap whenever the DB is unreachable then.
export const dynamic = "force-dynamic";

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