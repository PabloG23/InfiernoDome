-- ==============================================================================
-- V5: Reglas confirmadas por cliente para Eje 1 + Cobros por Actividad
-- - 1 clase muestra gratis por usuario nuevo (trial_class_used)
-- - Precio por actividad/disciplina (plans.discipline_id)
-- - Fecha de corte individual / aniversario (subscriptions.billing_anchor_day)
-- ==============================================================================

ALTER TABLE users
    ADD COLUMN trial_class_used BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE class_bookings
    ADD COLUMN is_trial BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE plans
    ADD COLUMN discipline_id UUID REFERENCES class_disciplines(id);

ALTER TABLE subscriptions
    ADD COLUMN billing_anchor_day SMALLINT NOT NULL DEFAULT 1,
    ADD COLUMN auto_renew BOOLEAN NOT NULL DEFAULT FALSE,
    ADD CONSTRAINT chk_billing_anchor_day CHECK (billing_anchor_day BETWEEN 1 AND 31);

CREATE INDEX idx_plans_discipline ON plans(discipline_id);
