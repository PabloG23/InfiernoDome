-- ==============================================================================
-- V3: Eje 2 — Academia de Fútbol Infantil
-- Incluye pase de lista diario, evaluaciones de Radar 6 ejes, métricas
-- configurables por el administrador (cero pruebas hardcodeadas) y partidos externos.
-- ==============================================================================

CREATE TABLE academy_groups (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name           VARCHAR(80) NOT NULL UNIQUE, -- Ej. Sub-6, Sub-8, Sub-10, Sub-12, Sub-14
    min_age        SMALLINT,
    max_age        SMALLINT,
    coach_user_id  UUID REFERENCES users(id),
    schedule_text  VARCHAR(200),
    active         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE academy_students (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_user_id     UUID NOT NULL REFERENCES users(id),
    group_id           UUID NOT NULL REFERENCES academy_groups(id),
    full_name          VARCHAR(160) NOT NULL,
    birth_date         DATE NOT NULL,
    position           VARCHAR(16) NOT NULL DEFAULT 'MED',
    dorsal             SMALLINT,
    photo_r2_key       VARCHAR(500),
    emergency_contact  VARCHAR(160),
    medical_notes      TEXT,
    active             BOOLEAN NOT NULL DEFAULT TRUE,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_student_position CHECK (position IN ('POR', 'DEF', 'MED', 'DEL'))
);

CREATE TABLE academy_attendance (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id           UUID NOT NULL REFERENCES academy_students(id) ON DELETE CASCADE,
    session_date         DATE NOT NULL,
    status               VARCHAR(20) NOT NULL,
    daily_badge          VARCHAR(32),
    recorded_by_coach_id UUID REFERENCES users(id),
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_attendance_student_date UNIQUE (student_id, session_date),
    CONSTRAINT chk_attendance_status CHECK (status IN ('PRESENT', 'LATE', 'ABSENT'))
);

-- Evaluaciones periódicas (Radar universal + nota del coach; funciona con o sin pruebas físicas)
CREATE TABLE academy_evaluations (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id        UUID NOT NULL REFERENCES academy_students(id) ON DELETE CASCADE,
    evaluation_period DATE NOT NULL, -- Primer día del mes evaluado (ej. 2026-05-01)
    coach_user_id     UUID REFERENCES users(id),
    technique_score   SMALLINT NOT NULL,
    physical_score    SMALLINT NOT NULL,
    tactics_score     SMALLINT NOT NULL,
    finishing_score   SMALLINT NOT NULL,
    discipline_score  SMALLINT NOT NULL,
    attendance_score  SMALLINT NOT NULL,
    overall_rating    SMALLINT NOT NULL,
    height_cm         NUMERIC(5,1),
    weight_kg         NUMERIC(5,1),
    coach_note        TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_eval_student_period UNIQUE (student_id, evaluation_period),
    CONSTRAINT chk_scores_range CHECK (
        technique_score BETWEEN 1 AND 99 AND
        physical_score BETWEEN 1 AND 99 AND
        tactics_score BETWEEN 1 AND 99 AND
        finishing_score BETWEEN 1 AND 99 AND
        discipline_score BETWEEN 1 AND 99 AND
        attendance_score BETWEEN 0 AND 100 AND
        overall_rating BETWEEN 1 AND 99
    )
);

-- Catálogo dinámico de pruebas/métricas específicas configurables por el admin
CREATE TABLE academy_metric_definitions (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name             VARCHAR(100) NOT NULL, -- Ej. "Dominadas 1 min", "Sprint 20m", "Precisión de Pase"
    unit             VARCHAR(24) NOT NULL,  -- Ej. "reps", "seg", "pts", "cm"
    lower_is_better  BOOLEAN NOT NULL DEFAULT FALSE,
    group_id         UUID REFERENCES academy_groups(id), -- NULL = aplica a todas las categorías
    active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE academy_evaluation_metrics (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    evaluation_id         UUID NOT NULL REFERENCES academy_evaluations(id) ON DELETE CASCADE,
    metric_definition_id  UUID NOT NULL REFERENCES academy_metric_definitions(id),
    value_numeric         NUMERIC(10,2) NOT NULL,
    CONSTRAINT uq_eval_metric UNIQUE (evaluation_id, metric_definition_id)
);

-- Partidos externos / amistosos de la Academia para sección pública de marketing
CREATE TABLE academy_external_matches (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id         UUID NOT NULL REFERENCES academy_groups(id),
    opponent_name    VARCHAR(140) NOT NULL,
    match_date       TIMESTAMPTZ NOT NULL,
    location         VARCHAR(180),
    goals_for        SMALLINT,
    goals_against    SMALLINT,
    scorers_summary  TEXT,
    photo_r2_keys    JSONB NOT NULL DEFAULT '[]'::jsonb,
    published        BOOLEAN NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_academy_students_parent ON academy_students(parent_user_id);
CREATE INDEX idx_academy_students_group ON academy_students(group_id);
CREATE INDEX idx_academy_attendance_date ON academy_attendance(session_date);
CREATE INDEX idx_academy_matches_published ON academy_external_matches(published, match_date DESC);
