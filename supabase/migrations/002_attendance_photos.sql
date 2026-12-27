CREATE TABLE IF NOT EXISTS academic_hub.attendance_photos (
  roll_number text NOT NULL REFERENCES public.students(roll_number) ON DELETE CASCADE ON UPDATE CASCADE,
  record_id text NOT NULL,
  image bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (roll_number, record_id)
);
