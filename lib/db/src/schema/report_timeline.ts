import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { reportsTable } from "./reports";

export const reportTimelineTable = pgTable("report_timeline", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").notNull().references(() => reportsTable.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  note: text("note"),
  authorName: text("author_name"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ReportTimeline = typeof reportTimelineTable.$inferSelect;
