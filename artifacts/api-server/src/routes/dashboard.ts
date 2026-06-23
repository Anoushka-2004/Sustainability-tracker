import { Router, type IRouter } from "express";
import { db, entriesTable } from "@workspace/db";
import { and, eq, gte } from "drizzle-orm";
import { GetDashboardSummaryQueryParams } from "@workspace/api-zod";
import { periodStartDate, type Period } from "../lib/period";
import { computeWeeklyTrend, computeTopLimitations } from "../lib/aggregate";

const router: IRouter = Router();

router.get("/dashboard/summary", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = GetDashboardSummaryQueryParams.safeParse(req.query);
  const period = (parsed.success ? parsed.data.period : undefined) as
    | Period
    | undefined;
  const start = periodStartDate(period);

  const condition = start
    ? and(eq(entriesTable.userId, req.user.id), gte(entriesTable.date, start))
    : eq(entriesTable.userId, req.user.id);

  const rows = await db
    .select({
      status: entriesTable.status,
      date: entriesTable.date,
      limitationTags: entriesTable.limitationTags,
    })
    .from(entriesTable)
    .where(condition);

  let greenDays = 0;
  let greyDays = 0;
  let redDays = 0;
  for (const row of rows) {
    if (row.status === "green") greenDays += 1;
    else if (row.status === "grey") greyDays += 1;
    else if (row.status === "red") redDays += 1;
  }
  const daysLogged = rows.length;
  const percentSustainable =
    daysLogged > 0 ? Math.round((greenDays / daysLogged) * 100) : null;

  res.json({
    percentSustainable,
    greenDays,
    greyDays,
    redDays,
    daysLogged,
    weeklyTrend: computeWeeklyTrend(rows),
    topLimitations: computeTopLimitations(rows),
  });
});

export default router;
