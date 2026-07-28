import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import {
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const clients = pgTable("clients", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  industry: text("industry"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const reportRuns = pgTable("report_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  clientId: uuid("client_id").notNull(),
  clientName: text("client_name").notNull(),
  reportDate: text("report_date").notNull(),
  periodStart: text("period_start").notNull(),
  periodEnd: text("period_end").notNull(),
  status: text("status").notNull().default("created"),
  request: jsonb("request").$type<Record<string, unknown>>().default({}),
  sourceCounts: jsonb("source_counts").$type<Record<string, number>>().default({}),
  evidenceSummary: jsonb("evidence_summary").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const sourceDocuments = pgTable("source_documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  reportRunId: uuid("report_run_id").notNull(),
  sourceType: text("source_type").notNull(),
  externalId: text("external_id"),
  title: text("title").notNull(),
  url: text("url"),
  author: text("author"),
  sourceDate: text("source_date"),
  content: text("content"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const statusItems = pgTable("status_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  reportRunId: uuid("report_run_id").notNull(),
  clientId: uuid("client_id").notNull(),
  section: text("section").notNull(),
  project: text("project").notNull(),
  dueDate: text("due_date"),
  status: text("status").notNull(),
  notes: text("notes"),
  sourceIds: jsonb("source_ids").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow(),
});

export const performanceSnapshots = pgTable("performance_snapshots", {
  id: uuid("id").defaultRandom().primaryKey(),
  reportRunId: uuid("report_run_id").notNull(),
  clientId: uuid("client_id").notNull(),
  metricName: text("metric_name").notNull(),
  strategy: text("strategy"),
  campaign: text("campaign"),
  location: text("location"),
  product: text("product"),
  value: text("value").notNull(),
  periodStart: text("period_start"),
  periodEnd: text("period_end"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

export const recommendations = pgTable("recommendations", {
  id: uuid("id").defaultRandom().primaryKey(),
  reportRunId: uuid("report_run_id").notNull(),
  clientId: uuid("client_id").notNull(),
  category: text("category").notNull(),
  summary: text("summary").notNull(),
  rationale: text("rationale"),
  priority: text("priority").default("medium"),
  sourceIds: jsonb("source_ids").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow(),
});

export const generatedFiles = pgTable("generated_files", {
  id: uuid("id").defaultRandom().primaryKey(),
  reportRunId: uuid("report_run_id").notNull(),
  kind: text("kind").notNull().default("xlsx"),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  contentBase64: text("content_base64"),
  sizeBytes: integer("size_bytes").notNull(),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const deliveryDrafts = pgTable("delivery_drafts", {
  id: uuid("id").defaultRandom().primaryKey(),
  reportRunId: uuid("report_run_id").notNull(),
  provider: text("provider").notNull().default("outlook"),
  externalMessageId: text("external_message_id"),
  webLink: text("web_link"),
  status: text("status").notNull().default("draft"),
  recipients: jsonb("recipients").$type<{ to: string[]; cc: string[] }>().default({ to: [], cc: [] }),
  subject: text("subject"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const refreshRuns = pgTable("refresh_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  kind: text("kind").notNull(),
  status: text("status").notNull(),
  detail: jsonb("detail").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return drizzle(neon(url));
}
