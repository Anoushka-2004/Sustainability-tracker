import { Router, type IRouter } from "express";
import {
  db,
  usersTable,
  profilesTable,
  teamsTable,
  clustersTable,
  entriesTable,
} from "@workspace/db";
import { eq, like } from "drizzle-orm";

const router: IRouter = Router();

const DEMO_PREFIX = "demo-";

interface SelfOrg {
  clusterId: number;
  teamId: number;
}

async function loadAdminOrg(userId: string): Promise<SelfOrg | null> {
  const [row] = await db
    .select({
      role: profilesTable.role,
      teamId: profilesTable.teamId,
      clusterId: clustersTable.id,
    })
    .from(profilesTable)
    .innerJoin(teamsTable, eq(profilesTable.teamId, teamsTable.id))
    .innerJoin(clustersTable, eq(teamsTable.clusterId, clustersTable.id))
    .where(eq(profilesTable.id, userId));
  if (!row || row.role !== "admin") return null;
  return { clusterId: row.clusterId, teamId: row.teamId };
}

const DEMO_PEOPLE = [
  "Maya Lindgren",
  "Arjun Patel",
  "Sofia Rossi",
  "Daniel Cho",
  "Yara Mansour",
  "Felix Brandt",
];

const STATUSES: Array<{ status: string; weight: number }> = [
  { status: "green", weight: 60 },
  { status: "grey", weight: 25 },
  { status: "red", weight: 15 },
];

const LIMITATIONS = [
  "Staffing / capacity",
  "Scope creep",
  "Client demands",
  "Unclear direction",
  "Tooling / tech",
  "Long hours",
  "Personal / wellbeing",
  "Other",
];

const FEELINGS = [
  "Steady week, good momentum.",
  "A lot on, but manageable.",
  "Stretched thin on deadlines.",
  "Context switching all day.",
  "Recovered after a tough start.",
];

function pickStatus(seed: number): string {
  const total = STATUSES.reduce((s, x) => s + x.weight, 0);
  let r = (seed * 9301 + 49297) % total;
  for (const s of STATUSES) {
    if (r < s.weight) return s.status;
    r -= s.weight;
  }
  return "green";
}

function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

router.post("/admin/demo/seed", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const org = await loadAdminOrg(req.user.id);
  if (!org) {
    res.status(403).json({ error: "Not permitted" });
    return;
  }

  // Distribute demo users across the teams in the admin's cluster.
  const teams = await db
    .select({ id: teamsTable.id })
    .from(teamsTable)
    .where(eq(teamsTable.clusterId, org.clusterId));
  const teamIds = teams.length > 0 ? teams.map((t) => t.id) : [org.teamId];

  let usersCreated = 0;
  let entriesCreated = 0;

  for (let i = 0; i < DEMO_PEOPLE.length; i++) {
    const id = `${DEMO_PREFIX}${i + 1}`;
    const name = DEMO_PEOPLE[i];
    const teamId = teamIds[i % teamIds.length];

    const insertedUser = await db
      .insert(usersTable)
      .values({
        id,
        email: `${id}@example.com`,
        firstName: name.split(" ")[0],
        lastName: name.split(" ")[1] ?? null,
      })
      .onConflictDoNothing()
      .returning();
    if (insertedUser.length > 0) usersCreated += 1;

    await db
      .insert(profilesTable)
      .values({ id, name, role: "member", teamId })
      .onConflictDoUpdate({
        target: profilesTable.id,
        set: { name, teamId },
      });

    // 28 days of history, weekdays only.
    for (let d = 0; d < 28; d++) {
      const day = new Date();
      day.setUTCHours(0, 0, 0, 0);
      day.setUTCDate(day.getUTCDate() - d);
      const dow = day.getUTCDay();
      if (dow === 0 || dow === 6) continue;

      const seed = i * 100 + d;
      const status = pickStatus(seed);
      const tags: string[] =
        status === "green"
          ? []
          : [LIMITATIONS[seed % LIMITATIONS.length]].concat(
              status === "red" ? [LIMITATIONS[(seed + 3) % LIMITATIONS.length]] : [],
            );
      const feeling = seed % 4 === 0 ? FEELINGS[seed % FEELINGS.length] : null;

      const inserted = await db
        .insert(entriesTable)
        .values({
          userId: id,
          date: toDateStr(day),
          status,
          feeling,
          limitationTags: tags,
          note: null,
        })
        .onConflictDoNothing()
        .returning();
      if (inserted.length > 0) entriesCreated += 1;
    }
  }

  res.json({ usersCreated, entriesCreated, usersRemoved: 0, entriesRemoved: 0 });
});

router.post("/admin/demo/reset", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const org = await loadAdminOrg(req.user.id);
  if (!org) {
    res.status(403).json({ error: "Not permitted" });
    return;
  }

  const removedEntries = await db
    .delete(entriesTable)
    .where(like(entriesTable.userId, `${DEMO_PREFIX}%`))
    .returning();
  await db
    .delete(profilesTable)
    .where(like(profilesTable.id, `${DEMO_PREFIX}%`));
  const removedUsers = await db
    .delete(usersTable)
    .where(like(usersTable.id, `${DEMO_PREFIX}%`))
    .returning();

  res.json({
    usersCreated: 0,
    entriesCreated: 0,
    usersRemoved: removedUsers.length,
    entriesRemoved: removedEntries.length,
  });
});

export default router;
