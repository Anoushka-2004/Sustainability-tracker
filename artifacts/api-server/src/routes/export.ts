import { Router, type IRouter } from "express";
import {
  db,
  entriesTable,
  profilesTable,
  teamsTable,
  clustersTable,
} from "@workspace/db";
import { and, eq, gte, asc, type SQL } from "drizzle-orm";
import { GetScopeSummaryQueryParams } from "@workspace/api-zod";
import { periodStartDate, type Period } from "../lib/period";

const router: IRouter = Router();

interface SelfProfile {
  id: string;
  role: string;
  teamId: number;
  clusterId: number;
}

async function loadSelf(userId: string): Promise<SelfProfile | null> {
  const [row] = await db
    .select({
      id: profilesTable.id,
      role: profilesTable.role,
      teamId: profilesTable.teamId,
      clusterId: clustersTable.id,
    })
    .from(profilesTable)
    .innerJoin(teamsTable, eq(profilesTable.teamId, teamsTable.id))
    .innerJoin(clustersTable, eq(teamsTable.clusterId, clustersTable.id))
    .where(eq(profilesTable.id, userId));
  return row ?? null;
}

function csvCell(value: string | null | undefined): string {
  const s = value == null ? "" : String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

router.get("/export/entries.csv", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = GetScopeSummaryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const { scopeType, scopeId } = parsed.data;
  const period = parsed.data.period as Period | undefined;

  const self = await loadSelf(req.user.id);
  if (!self) {
    res.status(403).json({ error: "Complete onboarding first" });
    return;
  }
  if (self.role !== "lead" && self.role !== "admin") {
    res.status(403).json({ error: "Not permitted" });
    return;
  }

  let scopeCondition: SQL | undefined;
  switch (scopeType) {
    case "me": {
      scopeCondition = eq(entriesTable.userId, self.id);
      break;
    }
    case "team": {
      if (scopeId == null) {
        res.status(400).json({ error: "scopeId is required for team scope" });
        return;
      }
      if (self.role === "lead" && scopeId !== self.teamId) {
        res.status(403).json({ error: "Not permitted" });
        return;
      }
      scopeCondition = eq(teamsTable.id, scopeId);
      break;
    }
    case "cluster": {
      if (self.role !== "admin") {
        res.status(403).json({ error: "Not permitted" });
        return;
      }
      if (scopeId == null || scopeId !== self.clusterId) {
        res.status(403).json({ error: "Not permitted" });
        return;
      }
      scopeCondition = eq(clustersTable.id, scopeId);
      break;
    }
    case "all": {
      if (self.role !== "admin") {
        res.status(403).json({ error: "Not permitted" });
        return;
      }
      scopeCondition = undefined;
      break;
    }
    default: {
      res.status(400).json({ error: "Invalid scope" });
      return;
    }
  }

  const start = periodStartDate(period);
  const conditions: SQL[] = [];
  if (scopeCondition) conditions.push(scopeCondition);
  if (start) conditions.push(gte(entriesTable.date, start));

  const rows = await db
    .select({
      date: entriesTable.date,
      status: entriesTable.status,
      feeling: entriesTable.feeling,
      limitationTags: entriesTable.limitationTags,
      note: entriesTable.note,
      userName: profilesTable.name,
      teamName: teamsTable.name,
      clusterName: clustersTable.name,
    })
    .from(entriesTable)
    .innerJoin(profilesTable, eq(entriesTable.userId, profilesTable.id))
    .innerJoin(teamsTable, eq(profilesTable.teamId, teamsTable.id))
    .innerJoin(clustersTable, eq(teamsTable.clusterId, clustersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(entriesTable.date), asc(profilesTable.name));

  const header = [
    "Date",
    "Name",
    "Team",
    "Cluster",
    "Status",
    "Feeling",
    "Limitations",
    "Note",
  ];
  const lines = [header.join(",")];
  for (const row of rows) {
    lines.push(
      [
        csvCell(row.date),
        csvCell(row.userName),
        csvCell(row.teamName),
        csvCell(row.clusterName),
        csvCell(row.status),
        csvCell(row.feeling),
        csvCell((row.limitationTags ?? []).join("; ")),
        csvCell(row.note),
      ].join(","),
    );
  }
  const csv = lines.join("\r\n");

  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="sustainability-${scopeType}-${stamp}.csv"`,
  );
  res.send(csv);
});

export default router;
