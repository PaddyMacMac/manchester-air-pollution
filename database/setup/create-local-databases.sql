-- Creates the mtp login role and the mtp and mtp_test databases on a PostgreSQL 16+ server you
-- already run (instead of the Docker container). Run it as a superuser, for example:
--
--   psql -h localhost -U postgres -d postgres -f database/setup/create-local-databases.sql
--
-- ./scripts/setup.sh --local-db and .\scripts\setup.ps1 -LocalDb run it for you. It is safe to run
-- again: anything that already exists is left alone. The password matches the defaults in .env;
-- change both for anything other than a development machine.
--
-- Flyway creates the tables on the application's first start, so this file only needs the role,
-- the empty databases and the right to create tables in their "public" schema.

\set ON_ERROR_STOP on

SELECT 'CREATE ROLE mtp LOGIN PASSWORD ''mtp'''
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'mtp')
\gexec

SELECT 'CREATE DATABASE mtp OWNER mtp ENCODING ''UTF8'' TEMPLATE template0'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'mtp')
\gexec

-- Used only by the integration tests, which empty its tables before every run.
SELECT 'CREATE DATABASE mtp_test OWNER mtp ENCODING ''UTF8'' TEMPLATE template0'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'mtp_test')
\gexec

-- If either database existed already with another owner, mtp still needs to create tables in it.
\connect mtp
GRANT ALL ON SCHEMA public TO mtp;
\connect mtp_test
GRANT ALL ON SCHEMA public TO mtp;

SELECT datname AS database, pg_get_userbyid(datdba) AS owner
FROM pg_database
WHERE datname IN ('mtp', 'mtp_test')
ORDER BY datname;
