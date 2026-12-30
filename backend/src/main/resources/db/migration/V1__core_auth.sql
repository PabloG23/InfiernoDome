-- ==============================================================================
-- V1: Núcleo Transversal — Usuarios, Roles Múltiples y Seguridad Base
-- Un usuario puede tener múltiples roles simultáneos (ej. MEMBER + PARENT).
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(160) NOT NULL UNIQUE,
    phone_whatsapp  VARCHAR(30),
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(160) NOT NULL,
    avatar_r2_key   VARCHAR(500),
    qr_member_code  VARCHAR(64) NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_roles (
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role            VARCHAR(32) NOT NULL,
    PRIMARY KEY (user_id, role),
    CONSTRAINT chk_user_role CHECK (role IN ('ADMIN', 'COACH', 'MEMBER', 'PARENT'))
);

CREATE INDEX idx_users_phone ON users(phone_whatsapp);
CREATE INDEX idx_user_roles_role ON user_roles(role);
