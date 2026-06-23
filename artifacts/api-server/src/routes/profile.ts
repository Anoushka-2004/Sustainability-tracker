import { Router, type IRouter } from "express";
import { db, profilesTable, teamsTable, clustersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { SaveMyProfileBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function loadProfile(userId: string) {
  const [row] = await db
    .select({
      id: profilesTable.id,
      name: profilesTable.name,
      role: profilesTable.role,
      teamId: teamsTable.id,
      teamName: teamsTable.name,
      clusterId: clustersTable.id,
      clusterName: clustersTable.name,
    })
    .from(profilesTable)
    .innerJoin(teamsTable, eq(profilesTable.teamId, teamsTable.id))
    .innerJoin(clustersTable, eq(teamsTable.clusterId, clustersTable.id))
    .where(eq(profilesTable.id, userId));
  return row ?? null;
}

router.get("/profile/me", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const profile = await loadProfile(req.user.id);
  res.json({
    profile: profile
      ? { ...profile, email: req.user.email ?? null }
      : null,
  });
});

router.post("/profile", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = SaveMyProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const name = parsed.data.name.trim();
  const clusterName = parsed.data.clusterName.trim();
  const teamName = parsed.data.teamName.trim();

  // Upsert cluster by name
  let [cluster] = await db
    .select()
    .from(clustersTable)
    .where(eq(clustersTable.name, clusterName));
  if (!cluster) {
    [cluster] = await db
      .insert(clustersTable)
      .values({ name: clusterName })
      .returning();
  }

  // Upsert team by (name, clusterId)
  const teamsInCluster = await db
    .select()
    .from(teamsTable)
    .where(eq(teamsTable.clusterId, cluster.id));
  let team = teamsInCluster.find((t) => t.name === teamName);
  if (!team) {
    [team] = await db
      .insert(teamsTable)
      .values({ name: teamName, clusterId: cluster.id })
      .returning();
  }

  // Upsert profile
  await db
    .insert(profilesTable)
    .values({ id: req.user.id, name, teamId: team.id })
    .onConflictDoUpdate({
      target: profilesTable.id,
      set: { name, teamId: team.id },
    });

  const profile = await loadProfile(req.user.id);
  res.json({ ...profile, email: req.user.email ?? null });
});

export default router;
