export type Period = "this_month" | "last_30_days" | "all_time";

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Returns the inclusive start date (YYYY-MM-DD) for a period, or null for
 * all_time (no lower bound). All math is done in UTC so the resulting date
 * string is stable regardless of the server's local timezone.
 */
export function periodStartDate(period: Period | undefined): string | null {
  const now = new Date();
  switch (period) {
    case "last_30_days": {
      const start = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
      );
      start.setUTCDate(start.getUTCDate() - 29);
      return toISODate(start);
    }
    case "this_month": {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      return toISODate(start);
    }
    case "all_time":
    default:
      return null;
  }
}
