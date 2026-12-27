-- Run once in the Supabase SQL Editor after reviewing.
-- The dashboard has no attendance value until one is recorded.
ALTER TABLE public.students ALTER COLUMN attendance DROP NOT NULL;
ALTER TABLE public.students ALTER COLUMN attendance DROP DEFAULT;

CREATE SCHEMA IF NOT EXISTS academic_hub;
CREATE TABLE IF NOT EXISTS academic_hub.workspace (
  id integer PRIMARY KEY CHECK (id = 1),
  revision bigint NOT NULL DEFAULT 0,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb
);
INSERT INTO academic_hub.workspace (id) VALUES (1) ON CONFLICT DO NOTHING;
