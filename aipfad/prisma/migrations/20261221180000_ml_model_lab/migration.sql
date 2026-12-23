-- Stufe 3 (Maschinelles Lernen): rein additiver Enum-Wert für das Modell-Labor.
-- Keine Änderung an vorhandenen Lab-Zeilen, Nutzerkonten oder Fortschritten.
ALTER TYPE "LabKind" ADD VALUE IF NOT EXISTS 'ML_MODEL';
