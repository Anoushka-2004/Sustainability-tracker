import {
  date,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";
import { usersTable } from "./auth";

export const clustersTable = pgTable("clusters", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull().unique(),
});

export const teamsTable = pgTable(
  "teams",
  {
    id: serial("id").primaryKey(),
    name: varchar("name").notNull(),
    clusterId: integer("cluster_id")
      .notNull()
      .references(() => clustersTable.id),
  },
  (table) => [unique("teams_name_cluster_unique").on(table.name, table.clusterId)],
);

export const profilesTable = pgTable("profiles", {
  id: varchar("id")
    .primaryKey()
    .references(() => usersTable.id),
  name: varchar("name").notNull(),
  role: varchar("role").notNull().default("member"),
  teamId: integer("team_id")
    .notNull()
    .references(() => teamsTable.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const entriesTable = pgTable(
  "entries",
  {
    id: serial("id").primaryKey(),
    userId: varchar("user_id")
      .notNull()
      .references(() => usersTable.id),
    date: date("date").notNull(),
    status: varchar("status").notNull(),
    feeling: text("feeling"),
    limitationTags: text("limitation_tags").array().notNull().default([]),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [unique("entries_user_date_unique").on(table.userId, table.date)],
);

export type Cluster = typeof clustersTable.$inferSelect;
export type Team = typeof teamsTable.$inferSelect;
export type Profile = typeof profilesTable.$inferSelect;
export type Entry = typeof entriesTable.$inferSelect;
