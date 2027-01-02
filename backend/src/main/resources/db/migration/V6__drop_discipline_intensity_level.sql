-- ==============================================================================
-- V6: Eliminar intensity_level de class_disciplines (simplificación de catálogo)
-- ==============================================================================

ALTER TABLE class_disciplines
    DROP COLUMN IF EXISTS intensity_level;
