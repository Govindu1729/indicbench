import { AppShell } from "@/components/app-shell";
import { getInitialPageData } from "@/lib/data";

/**
 * Server component entry.
 *
 * Fetches stats, leaderboard, benchmarks, and models on the server so the
 * first HTML paint contains real content (SEO + fast paint). The data is
 * passed to the client shell as React Query initial data; any query that
 * fails on the server (e.g. database unreachable) degrades to null and the
 * client fetches/refetches normally.
 */
export const dynamic = "force-dynamic";

export default async function Home() {
  const initialData = await getInitialPageData();

  return <AppShell initialData={initialData} />;
}
