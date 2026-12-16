-- Stufe 6 (HTTP & APIs): rein additiver Enum-Wert für das HTTP-Labor.
-- Keine Änderung an vorhandenen Lab-Zeilen, Nutzerkonten oder Fortschritten.
ALTER TYPE "LabKind" ADD VALUE IF NOT EXISTS 'HTTP_API';
