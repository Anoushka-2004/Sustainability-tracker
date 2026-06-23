import { Router, type IRouter } from "express";
import { db, clustersTable, teamsTable, profilesTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import {
  ListTeamsQueryParams,
  RenameClusterBody,
  RenameTeamBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function isAdmin(userId: string): Promise<boolean> {
  const [row] = await db
    .select({ role: profilesTable.role })
    .from(profilesTable)
    .where(eq(profilesTable.id, userId));
  return row?.role === "admin";
}

router.get("/clusters", async (_req, res) => {
  const rows = await db
    .select()
    .from(clustersTable)
    .orderBy(asc(clustersTable.name));
  res.json(rows);
});

router.get("/teams", async (req, res) => {
  const parsed = ListTeamsQueryParams.safeParse(req.query);
  const clusterId = parsed.success ? parsed.data.clusterId : undefined;

  const rows = clusterId
    ? await db
        .select()
        .from(teamsTable)
        .where(eq(teamsTable.clusterId, clusterId))
        .orderBy(asc(teamsTable.name))
    : await db.select().from(teamsTable).orderBy(asc(teamsTable.name));

  res.json(rows);
});

router.patch("/clusters/:id", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  if (!(await isAdmin(req.user.id))) {
    res.status(403).json({ error: "Not permitted" });
    return;
  }
  const id = Number(req.params.id);
  const parsed = RenameClusterBody.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const name = parsed.data.name.trim();
  if (!name) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [row] = await db
    .update(clustersTable)
    .set({ name })
    .where(eq(clustersTable.id, id))
    .returning();
  if (!row) {
    res.status(400).json({ error: "Unknown cluster" });
    return;
  }
  res.json(row);
});

router.patch("/teams/:id", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  if (!(await isAdmin(req.user.id))) {
    res.status(403).json({ error: "Not permitted" });
    return;
  }
  const id = Number(req.params.id);
  const parsed = RenameTeamBody.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const name = parsed.data.name.trim();
  if (!name) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [row] = await db
    .update(teamsTable)
    .set({ name })
    .where(eq(teamsTable.id, id))
    .returning();
  if (!row) {
    res.status(400).json({ error: "Unknown team" });
    return;
  }
  res.json(row);
});

export default router;
