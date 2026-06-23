import { Router, type IRouter } from "express";
import { db, entriesTable } from "@workspace/db";
import { and, eq, gte, desc } from "drizzle-orm";
import { ListMyEntriesQueryParams, UpsertMyEntryBody } from "@workspace/api-zod";
import { periodStartDate, type Period } from "../lib/period";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const router: IRouter = Router();

type EntryRow = typeof entriesTable.$inferSelect;

function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function serialize(row: EntryRow) {
  return {
    id: row.id,
    date: row.date,
    status: row.status,
    feeling: row.feeling ?? null,
    limitationTags: row.limitationTags ?? [],
    note: row.note ?? null,
    createdAt:
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : String(row.createdAt),
  };
}

router.get("/entries", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = ListMyEntriesQueryParams.safeParse(req.query);
  const period = (parsed.success ? parsed.data.period : undefined) as
    | Period
    | undefined;
  const start = periodStartDate(period);

  const condition = start
    ? and(eq(entriesTable.userId, req.user.id), gte(entriesTable.date, start))
    : eq(entriesTable.userId, req.user.id);

  const rows = await db
    .select()
    .from(entriesTable)
    .where(condition)
    .orderBy(desc(entriesTable.date));

  res.json(rows.map(serialize));
});

router.put("/entries", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = UpsertMyEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const { date, status, feeling, limitationTags, note } = parsed.data;

  const [row] = await db
    .insert(entriesTable)
    .values({
      userId: req.user.id,
      date: toDateStr(date),
      status,
      feeling: feeling ?? null,
      limitationTags: limitationTags ?? [],
      note: note ?? null,
    })
    .onConflictDoUpdate({
      target: [entriesTable.userId, entriesTable.date],
      set: {
        status,
        feeling: feeling ?? null,
        limitationTags: limitationTags ?? [],
        note: note ?? null,
      },
    })
    .returning();

  res.json(serialize(row));
});

router.delete("/entries/:id", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const [row] = await db
    .delete(entriesTable)
    .where(and(eq(entriesTable.id, id), eq(entriesTable.userId, req.user.id)))
    .returning();

  if (!row) {
    res.status(404).json({ error: "Entry not found" });
    return;
  }

  res.json({ deleted: true });
});

router.get("/entries/by-date", async (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const date = req.query.date;
  if (typeof date !== "string" || !ISO_DATE.test(date)) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const [row] = await db
    .select()
    .from(entriesTable)
    .where(
      and(eq(entriesTable.userId, req.user.id), eq(entriesTable.date, date)),
    );

  res.json({ entry: row ? serialize(row) : null });
});

export default router;
