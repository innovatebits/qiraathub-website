# Hosted schema bootstrap (manual, owner-run)

One-off SQL for a hosted Supabase project that has **no application schema yet** (for example a newly created
project). The repository's source of truth remains `supabase/migrations/`; `01-apply.sql` is those files
concatenated unchanged, in filename order, in a single transaction.

| File | Purpose |
|---|---|
| `01-apply.sql` | Applies all migrations. Refuses to run if the application tables already exist. |
| `02-verify.sql` | Read-only check of tables, RLS flags, functions and anon privileges. |
| `03-rollback.sql` | **Destructive.** Drops the application tables and functions (all rows). |

Run them in the hosted project's SQL editor, after confirming the project name in the dashboard header. Never run
them against a project holding data you need to keep.

- This does **not** create `supabase_migrations.schema_migrations`. Before adopting `supabase db push`, baseline
  the applied versions with `supabase migration repair --status applied <version>`.
- `01-apply.sql` must be regenerated (concatenate `supabase/migrations/*.sql` again) whenever a migration is
  added; it is a snapshot of the 9 migrations up to `20261207000000`.
- Tested only against the local Supabase stack (rollback to empty, apply, verify, guard). Not yet run on a hosted
  project; see `hosted-supabase-verification.md`.
