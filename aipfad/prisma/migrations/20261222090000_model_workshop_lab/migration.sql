-- Stufe 19 (Fortgeschrittene Techniken): rein additiver Enum-Wert für die Modell-Werkstatt.
-- Keine Änderung an vorhandenen Lab-Zeilen, Nutzerkonten oder Fortschritten.
ALTER TYPE "LabKind" ADD VALUE IF NOT EXISTS 'MODEL_WORKSHOP';
