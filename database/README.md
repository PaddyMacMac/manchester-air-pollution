# Database scripts

The app's schema is managed by Flyway migrations in
[`backend/src/main/resources/db/migration`](../backend/src/main/resources/db/migration). This folder
contains optional SQL scripts:

- `setup/`: create local PostgreSQL roles and databases.
- `seed/`: load the 2 December 2026 sample export into the app schema.
- `queries/`: example air-quality and data-quality reports.
- `maintenance/`: clear imported readings (destructive).
- `analysis/`: standalone flat and normalized versions of the sample export.
- `tests/`: run the scripts against a temporary PostgreSQL database.

Run the SQL checks from the repository root with a PostgreSQL role that can create databases:

```sh
bash database/tests/run-sql-tests.sh
```

Add `--with-setup` to also test the database setup script; that requires a PostgreSQL superuser.
The app normally runs its own embedded PostgreSQL database, so no separate database setup is needed
to run the app.
