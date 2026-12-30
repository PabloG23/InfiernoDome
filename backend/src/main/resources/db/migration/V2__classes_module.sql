-- ==============================================================================
-- V2: Eje 1 — Clases Funcionales (Disciplinas, Horarios, Sesiones y Reservas)
-- Incluye bloqueo optimista (version) en class_sessions para concurrencia real.
-- ==============================================================================

CREATE TABLE class_disciplines (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug             VARCHAR(80) NOT NULL UNIQUE,
    name             VARCHAR(120) NOT NULL,
    description      TEXT,
    intensity_level  VARCHAR(32) NOT NULL DEFAULT 'TODOS',
    cover_r2_key     VARCHAR(500),
    active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE class_templates (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    discipline_id     UUID NOT NULL REFERENCES class_disciplines(id),
    coach_user_id     UUID REFERENCES users(id),
    day_of_week       SMALLINT NOT NULL, -- 1 = Lunes ... 7 = Domingo (ISO-8601)
    start_time        TIME NOT NULL,
    duration_minutes  INTEGER NOT NULL DEFAULT 50,
    zone              VARCHAR(80) NOT NULL DEFAULT 'Turf Principal',
    default_capacity  INTEGER NOT NULL DEFAULT 16,
    active            BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_day_of_week CHECK (day_of_week BETWEEN 1 AND 7),
    CONSTRAINT chk_default_capacity CHECK (default_capacity > 0)
);

CREATE TABLE class_sessions (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id       UUID REFERENCES class_templates(id),
    discipline_id     UUID NOT NULL REFERENCES class_disciplines(id),
    coach_user_id     UUID REFERENCES users(id),
    session_date      DATE NOT NULL,
    start_at          TIMESTAMPTZ NOT NULL,
    duration_minutes  INTEGER NOT NULL DEFAULT 50,
    zone              VARCHAR(80) NOT NULL DEFAULT 'Turf Principal',
    max_capacity      INTEGER NOT NULL DEFAULT 16,
    booked_count      INTEGER NOT NULL DEFAULT 0,
    status            VARCHAR(24) NOT NULL DEFAULT 'SCHEDULED',
    version           BIGINT NOT NULL DEFAULT 0,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_session_status CHECK (status IN ('SCHEDULED', 'CANCELLED', 'COMPLETED')),
    CONSTRAINT chk_session_capacity CHECK (booked_count >= 0 AND booked_count <= max_capacity)
);

CREATE TABLE class_bookings (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id         UUID NOT NULL REFERENCES class_sessions(id) ON DELETE CASCADE,
    user_id            UUID NOT NULL REFERENCES users(id),
    status             VARCHAR(24) NOT NULL DEFAULT 'CONFIRMED',
    waitlist_position  INTEGER,
    checked_in_at      TIMESTAMPTZ,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_booking_session_user UNIQUE (session_id, user_id),
    CONSTRAINT chk_booking_status CHECK (status IN ('CONFIRMED', 'WAITLIST', 'CANCELLED', 'CHECKED_IN', 'NO_SHOW'))
);

CREATE INDEX idx_class_sessions_date ON class_sessions(session_date, start_at);
CREATE INDEX idx_class_bookings_user ON class_bookings(user_id, status);
