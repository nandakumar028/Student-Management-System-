CREATE TABLE IF NOT EXISTS public.students (
    roll_number TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    initials TEXT NOT NULL DEFAULT '',
    course TEXT NOT NULL DEFAULT 'BCA',
    year TEXT NOT NULL DEFAULT 'Year 3',
    status TEXT NOT NULL DEFAULT 'Active',
    attendance DOUBLE PRECISION NOT NULL DEFAULT 84
        CHECK (attendance >= 0 AND attendance <= 100),
    marks JSONB NOT NULL DEFAULT '[]'::jsonb,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
