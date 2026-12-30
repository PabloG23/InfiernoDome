-- ==============================================================================
-- V4: Núcleo Financiero Híbrido — Planes, Suscripciones y Ledger de Pagos
-- Soporta Clases Funcionales y Academia Infantil + Recepción y Stripe MX (SPEI/Tarjeta).
-- ==============================================================================

CREATE TABLE plans (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vertical          VARCHAR(24) NOT NULL, -- CLASSES | ACADEMY
    name              VARCHAR(140) NOT NULL,
    description       TEXT,
    billing_type      VARCHAR(24) NOT NULL, -- MONTHLY | CLASS_PACK | DROP_IN | ONE_TIME
    price_mxn         NUMERIC(10,2) NOT NULL,
    included_credits  INTEGER,              -- NULL = ilimitado
    stripe_price_id   VARCHAR(120),
    active            BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_plan_vertical CHECK (vertical IN ('CLASSES', 'ACADEMY')),
    CONSTRAINT chk_plan_billing_type CHECK (billing_type IN ('MONTHLY', 'CLASS_PACK', 'DROP_IN', 'ONE_TIME'))
);

CREATE TABLE subscriptions (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID NOT NULL REFERENCES users(id),
    student_id              UUID REFERENCES academy_students(id), -- Solo si vertical = ACADEMY
    plan_id                 UUID NOT NULL REFERENCES plans(id),
    status                  VARCHAR(24) NOT NULL DEFAULT 'ACTIVE',
    remaining_credits       INTEGER,
    current_period_start    DATE NOT NULL,
    current_period_end      DATE NOT NULL,
    stripe_customer_id      VARCHAR(120),
    stripe_subscription_id  VARCHAR(120),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_subscription_status CHECK (status IN ('ACTIVE', 'PAST_DUE', 'PAUSED', 'CANCELLED'))
);

CREATE TABLE payment_invoices (
    id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id           UUID REFERENCES subscriptions(id),
    user_id                   UUID NOT NULL REFERENCES users(id),
    concept                   VARCHAR(200) NOT NULL,
    amount_mxn                NUMERIC(10,2) NOT NULL,
    due_date                  DATE NOT NULL,
    status                    VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    payment_method            VARCHAR(32),
    stripe_payment_intent_id  VARCHAR(120),
    stripe_payment_link_url   VARCHAR(500),
    paid_at                   TIMESTAMPTZ,
    recorded_by_user_id       UUID REFERENCES users(id),
    last_reminder_sent_at     TIMESTAMPTZ,
    notes                     TEXT,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_invoice_status CHECK (status IN ('PENDING', 'PAID', 'OVERDUE', 'VOID')),
    CONSTRAINT chk_payment_method CHECK (
        payment_method IS NULL OR
        payment_method IN ('STRIPE_SPEI', 'STRIPE_CARD', 'STRIPE_OXXO', 'CASH_RECEPTION', 'TRANSFER_MANUAL', 'CARD_TERMINAL')
    )
);

CREATE INDEX idx_subscriptions_user ON subscriptions(user_id, status);
CREATE INDEX idx_invoices_due_status ON payment_invoices(status, due_date);
CREATE INDEX idx_invoices_user ON payment_invoices(user_id, created_at DESC);
