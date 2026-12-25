#!/usr/bin/env node
/**
 * Drift guard for generated database types (Phase 3B, ADR-028).
 *
 * Parses supabase/migrations/*.sql for the public schema surface —
 * `create table public.<name>`, its column definitions, `add column`
 * additions, and `create [or replace] function public.<name>` — and fails
 * when any of those names is missing from
 * packages/database/src/database.types.ts. That is the failure mode that
 * matters: a migration lands, the generated types are not regenerated, and
 * application code keeps compiling against a stale schema.
 *
 * This is a name-level guard, not a type-level one: it cannot prove column
 * types/nullability match. Regenerating with `bun run db:types` against a
 * migrated local stack remains the source of truth for shapes.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = join(root, "supabase", "migrations");
const typesPath = join(root, "packages", "database", "src", "database.types.ts");

const typesSource = readFileSync(typesPath, "utf8");

/** Names the generated types must contain, mapped to where they came from. */
const required = new Map();
const requireName = (name, origin) => {
  if (!required.has(name)) required.set(name, origin);
};

const COLUMN_LINE =
  /^\s{2}([a-z][a-z0-9_]*)\s+(uuid|text|smallint|integer|bigint|boolean|jsonb|timestamptz|date|interval)\b/;

for (const file of readdirSync(migrationsDir)
  .filter((name) => name.endsWith(".sql"))
  .sort()) {
  const sql = readFileSync(join(migrationsDir, file), "utf8");

  for (const match of sql.matchAll(/create table public\.([a-z][a-z0-9_]*)\s*\(([\s\S]*?)\n\);/g)) {
    const [, table, body] = match;
    requireName(table, `${file}: create table`);
    for (const line of body.split("\n")) {
      const column = line.match(COLUMN_LINE);
      if (column) requireName(column[1], `${file}: ${table}.${column[1]}`);
    }
  }

  for (const match of sql.matchAll(/add column(?: if not exists)?\s+([a-z][a-z0-9_]*)\b/g)) {
    requireName(match[1], `${file}: add column`);
  }

  for (const match of sql.matchAll(
    /create (?:or replace )?function public\.([a-z][a-z0-9_]*)\s*\(/g,
  )) {
    requireName(match[1], `${file}: create function`);
  }
}

const missing = [...required.entries()].filter(
  ([name]) => !new RegExp(`\\b${name}\\b`).test(typesSource),
);

if (missing.length > 0) {
  console.error(
    "database.types.ts is missing names declared in supabase/migrations/:\n" +
      missing.map(([name, origin]) => `  - ${name} (${origin})`).join("\n") +
      "\nRegenerate with: bun run supabase:start && bun run db:types",
  );
  process.exit(1);
}

console.log(
  `check:database-types OK — ${required.size} table/column/function names from migrations present in database.types.ts`,
);
