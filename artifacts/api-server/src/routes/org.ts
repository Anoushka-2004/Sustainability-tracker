import { Router, type IRouter } from "express";
import { db, clustersTable, teamsTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import { ListTeamsQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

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

export default router;
