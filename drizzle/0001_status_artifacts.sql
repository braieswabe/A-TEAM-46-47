ALTER TABLE "source_documents" ADD COLUMN IF NOT EXISTS "expires_at" timestamp;
ALTER TABLE "generated_files" ADD COLUMN IF NOT EXISTS "kind" text NOT NULL DEFAULT 'xlsx';
ALTER TABLE "generated_files" ALTER COLUMN "content_base64" DROP NOT NULL;
ALTER TABLE "generated_files" ADD COLUMN IF NOT EXISTS "expires_at" timestamp;

CREATE TABLE IF NOT EXISTS "delivery_drafts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "report_run_id" uuid NOT NULL,
  "provider" text NOT NULL DEFAULT 'outlook',
  "external_message_id" text,
  "web_link" text,
  "status" text NOT NULL DEFAULT 'draft',
  "recipients" jsonb DEFAULT '{"to":[],"cc":[]}'::jsonb,
  "subject" text,
  "created_at" timestamp DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "generated_files_report_run_id_idx" ON "generated_files" ("report_run_id");
CREATE INDEX IF NOT EXISTS "generated_files_expires_at_idx" ON "generated_files" ("expires_at");
CREATE INDEX IF NOT EXISTS "source_documents_expires_at_idx" ON "source_documents" ("expires_at");
CREATE INDEX IF NOT EXISTS "delivery_drafts_report_run_id_idx" ON "delivery_drafts" ("report_run_id");
