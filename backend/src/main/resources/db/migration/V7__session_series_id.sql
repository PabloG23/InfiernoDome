-- ==============================================================================
-- V7: Agrupación por serie en class_sessions para edición/cancelación estilo Calendar
-- Permite editar o cancelar "solo esta sesión" vs "esta y las siguientes de la serie".
-- ==============================================================================

ALTER TABLE class_sessions
    ADD COLUMN series_id UUID;

CREATE INDEX idx_class_sessions_series ON class_sessions(series_id, session_date);
