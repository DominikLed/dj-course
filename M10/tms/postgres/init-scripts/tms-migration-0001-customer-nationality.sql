-- Migration 0001: add customers.nationality
-- Runs after tms-latest.sql on a fresh database (init scripts execute in alphabetical order).
-- For an already initialised database apply it manually:
--   docker exec -i tms-postgres-container psql -U admin -d tms < postgres/init-scripts/tms-migration-0001-customer-nationality.sql

ALTER TABLE customers ADD COLUMN IF NOT EXISTS nationality VARCHAR(50);

-- Backfill existing customers with a deterministic nationality (based on id).
UPDATE customers
SET nationality = (ARRAY[
    'Poland', 'Germany', 'Czech Republic', 'Slovakia',
    'Lithuania', 'Ukraine', 'Netherlands', 'France'
])[(id % 8) + 1]
WHERE nationality IS NULL;
