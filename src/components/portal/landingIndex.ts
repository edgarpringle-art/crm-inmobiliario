// Remembers when each zone page last had enough listings, so a page does not drop in and out of
// Google while the inventory moves: it stays indexable for 30 days after falling below the minimum.
import { unstable_cache } from "next/cache";
import { getDb, query } from "@/lib/db";
import type { PortalProperty } from "./brand";
import { collectLandings, landingPath } from "./seo";

const GRACE_DAYS = 30;

/** Daily cron: stamps every zone page that meets the minimum today. */
export async function recordLandings(props: PortalProperty[]): Promise<number> {
  const paths = collectLandings(props).filter((l) => l.zone).map(landingPath);
  if (!paths.length) return 0;
  await getDb().execute("CREATE TABLE IF NOT EXISTS LandingIndex (path TEXT PRIMARY KEY, lastOk TEXT NOT NULL)");
  await getDb().execute({
    sql: `INSERT INTO LandingIndex (path, lastOk) SELECT value, ? FROM json_each(?) WHERE true
          ON CONFLICT(path) DO UPDATE SET lastOk = excluded.lastOk`,
    args: [new Date().toISOString(), JSON.stringify(paths)],
  });
  return paths.length;
}

const loadRecent = unstable_cache(async () => {
  const since = new Date(Date.now() - GRACE_DAYS * 86_400_000).toISOString();
  return (await query<{ path: string }>("SELECT path FROM LandingIndex WHERE lastOk >= ?", [since])).map((r) => String(r.path));
}, ["portal-recent-landings-v1"], { revalidate: 3600 });

/** Zone pages that met the minimum within the last 30 days (empty until the cron has run once). */
export async function recentLandings(): Promise<Set<string>> {
  return new Set(await loadRecent().catch(() => []));
}
