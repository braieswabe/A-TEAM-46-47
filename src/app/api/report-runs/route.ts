import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, jsonOk, requireActionAuth } from "@/lib/auth";
import { clients, getDb, reportRuns } from "@/lib/db";

const createRunSchema = z.object({
  clientName: z.string().min(1),
  clientId: z.string().uuid().optional(),
  reportDate: z.string().min(1),
  periodStart: z.string().min(1),
  periodEnd: z.string().min(1),
  jira: z
    .object({
      q: z.string().default(""),
      project: z.string().optional(),
      status: z.string().optional(),
      limit: z.number().int().positive().max(100).optional(),
    })
    .default({ q: "" }),
  outlook: z
    .object({
      q: z.string().default(""),
      limit: z.number().int().positive().max(50).optional(),
    })
    .default({ q: "" }),
  performanceCsv: z.string().optional(),
  notes: z.array(z.object({
    sourceType: z.enum(["meeting", "note_tracker", "manual"]),
    title: z.string().min(1),
    sourceDate: z.string().min(1),
    author: z.string().optional(),
    content: z.string().min(1),
    url: z.string().url().optional(),
  })).max(100).optional(),
});

export async function POST(req: NextRequest) {
  const denied = requireActionAuth(req);
  if (denied) return denied;

  const db = getDb();
  if (!db) return jsonError("DATABASE_URL is not configured", 500);

  const parsed = createRunSchema.safeParse(await req.json());
  if (!parsed.success) return jsonError(parsed.error.message);
  const input = parsed.data;

  let clientId = input.clientId;
  if (!clientId) {
    const existing = await db.select().from(clients).where(eq(clients.name, input.clientName)).limit(1);
    if (existing[0]) clientId = existing[0].id;
    else {
      const created = await db.insert(clients).values({ name: input.clientName }).returning();
      clientId = created[0].id;
    }
  }

  const run = await db
    .insert(reportRuns)
    .values({
      clientId,
      clientName: input.clientName,
      reportDate: input.reportDate,
      periodStart: input.periodStart,
      periodEnd: input.periodEnd,
      status: "created",
      request: input,
    })
    .returning();

  return jsonOk({ ok: true, reportRun: run[0] }, { status: 201 });
}
