-- Stufe 7 (KI-APIs & SDKs): rein additiver Enum-Wert für das KI-API-Labor.
-- Keine Änderung an vorhandenen Lab-Zeilen, Nutzerkonten oder Fortschritten.
ALTER TYPE "LabKind" ADD VALUE IF NOT EXISTS 'AI_API';
