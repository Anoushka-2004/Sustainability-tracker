import { Router, type IRouter } from "express";
import {
  db,
  entriesTable,
  profilesTable,
  teamsTable,
  clustersTable,
} from "@workspace/db";
import { and, eq, gte, type SQL } from "drizzle-orm";
import { GetScopeSummaryQueryParams } from "@workspace/api-zod";
import { periodStartDate, type Period } from "../lib/period";
import { computeWeeklyTrend, computeTopLimitations } from "../lib/aggregate";

const router: IRouter = Router();

type WatchListKind = "person" | "team" | "cluster";

interface SelfProfile {
  id: string;
  role: string;
  teamId: number;
  clusterId: number;
  clusterName: string;
}

async function loadSelf(userId: string): Promise<SelfProfile | null> {
  const [row] = await db
    .select({
      id: profilesTable.id,
      role: profilesTable.role,
      teamId: profilesTable.teamId,
      clusterId: clustersTable.id,
      clusterName: clustersTable.name,
    })
    .from(profilesTable)
    .innerJoin(teamsTable, eq(profilesTable.teamId, teamsTable.id))
    .innerJoin(clustersTable, eq(teamsTable.clusterId, clustersTable.id))
    .where(eq(profilesTable.id, userId));
  return row ?? null;
}

router.get("/scope/summary", async (req, res) => {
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

  // Resolve scope condition + permissions + presentation. Permissions are
  // enforced here on the server; the UI restrictions are convenience only.
  let scopeCondition: SQL | undefined;
  let watchListKind: WatchListKind;
  let scopeLabel: string;

  switch (scopeType) {
    case "me": {
      scopeCondition = eq(entriesTable.userId, self.id);
      watchListKind = "person";
      scopeLabel = "My data";
      break;
    }
    case "team": {
      if (self.role !== "lead" && self.role !== "admin") {
        res.status(403).json({ error: "Not permitted" });
        return;
      }
      if (scopeId == null) {
        res.status(400).json({ error: "scopeId is required for team scope" });
        return;
      }
      if (self.role === "lead" && scopeId !== self.teamId) {
        res.status(403).json({ error: "Not permitted" });
        return;
      }
      const [team] = await db
        .select({ id: teamsTable.id, name: teamsTable.name })
        .from(teamsTable)
        .where(eq(teamsTable.id, scopeId));
      if (!team) {
        res.status(400).json({ error: "Unknown team" });
        return;
      }
      scopeCondition = eq(teamsTable.id, scopeId);
      watchListKind = "person";
      scopeLabel = team.name;
      break;
    }
    case "cluster": {
      if (self.role !== "admin") {
        res.status(403).json({ error: "Not permitted" });
        return;
      }
      if (scopeId == null) {
        res
          .status(400)
          .json({ error: "scopeId is required for cluster scope" });
        return;
      }
      if (scopeId !== self.clusterId) {
        res.status(403).json({ error: "Not permitted" });
        return;
      }
      scopeCondition = eq(clustersTable.id, scopeId);
      watchListKind = "team";
      scopeLabel = self.clusterName;
      break;
    }
    case "all": {
      if (self.role !== "admin") {
        res.status(403).json({ error: "Not permitted" });
        return;
      }
      scopeCondition = undefined;
      watchListKind = "cluster";
      scopeLabel = "All clusters";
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
      status: entriesTable.status,
      date: entriesTable.date,
      limitationTags: entriesTable.limitationTags,
      userId: entriesTable.userId,
      userName: profilesTable.name,
      teamId: teamsTable.id,
      teamName: teamsTable.name,
      clusterId: clustersTable.id,
      clusterName: clustersTable.name,
    })
    .from(entriesTable)
    .innerJoin(profilesTable, eq(entriesTable.userId, profilesTable.id))
    .innerJoin(teamsTable, eq(profilesTable.teamId, teamsTable.id))
    .innerJoin(clustersTable, eq(teamsTable.clusterId, clustersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  let greenDays = 0;
  let greyDays = 0;
  let redDays = 0;
  const people = new Set<string>();
  // group key -> { name, redDays }
  const groups = new Map<string, { name: string; redDays: number }>();

  for (const row of rows) {
    people.add(row.userId);
    if (row.status === "green") greenDays += 1;
    else if (row.status === "grey") greyDays += 1;
    else if (row.status === "red") redDays += 1;

    let key: string;
    let name: string;
    if (watchListKind === "person") {
      key = row.userId;
      name = row.userName;
    } else if (watchListKind === "team") {
      key = String(row.teamId);
      name = row.teamName;
    } else {
      key = String(row.clusterId);
      name = row.clusterName;
    }

    let group = groups.get(key);
    if (!group) {
      group = { name, redDays: 0 };
      groups.set(key, group);
    }
    if (row.status === "red") group.redDays += 1;
  }

  const daysLogged = greenDays + greyDays + redDays;
  const percentSustainable =
    daysLogged > 0 ? Math.round((greenDays / daysLogged) * 100) : null;

  const watchList = Array.from(groups.entries())
    .map(([id, g]) => ({ id, name: g.name, redDays: g.redDays }))
    .filter((item) => item.redDays > 0)
    .sort((a, b) => b.redDays - a.redDays || a.name.localeCompare(b.name));

  res.json({
    scopeType,
    scopeLabel,
    percentSustainable,
    greenDays,
    greyDays,
    redDays,
    peopleLogged: people.size,
    daysLogged,
    watchListKind,
    watchList,
    weeklyTrend: computeWeeklyTrend(rows),
    topLimitations: computeTopLimitations(rows),
  });
});

export default router;
