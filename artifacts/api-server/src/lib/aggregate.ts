export interface WeekBucket {
  weekStart: string;
  green: number;
  grey: number;
  red: number;
}

export interface LimitationCount {
  tag: string;
  count: number;
}

/**
 * Returns the inclusive Monday (UTC) of the week that a YYYY-MM-DD date falls
 * in, as a YYYY-MM-DD string. Weeks are anchored to Monday so trends line up
 * with typical working weeks regardless of server timezone.
 */
function weekStartMonday(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  const day = d.getUTCDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  return d.toISOString().slice(0, 10);
}

/**
 * Buckets entries into weeks (Monday-anchored, UTC) counting green/grey/red
 * days. Result is sorted ascending by weekStart so the chart reads left→right.
 */
export function computeWeeklyTrend(
  rows: Array<{ date: string; status: string }>,
): WeekBucket[] {
  const byWeek = new Map<string, WeekBucket>();
  for (const row of rows) {
    const weekStart = weekStartMonday(row.date);
    let bucket = byWeek.get(weekStart);
    if (!bucket) {
      bucket = { weekStart, green: 0, grey: 0, red: 0 };
      byWeek.set(weekStart, bucket);
    }
    if (row.status === "green") bucket.green += 1;
    else if (row.status === "grey") bucket.grey += 1;
    else if (row.status === "red") bucket.red += 1;
  }
  return Array.from(byWeek.values()).sort((a, b) =>
    a.weekStart.localeCompare(b.weekStart),
  );
}

/**
 * Counts how often each limitation tag was selected across entries and returns
 * the most common first (ties broken alphabetically), capped at `limit`.
 */
export function computeTopLimitations(
  rows: Array<{ limitationTags: string[] }>,
  limit = 8,
): LimitationCount[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    for (const tag of row.limitationTags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}
