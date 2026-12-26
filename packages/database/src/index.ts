/**
 * `@qiraathub/database` is a leaf package (ADR-028): generated Supabase
 * types only, no runtime code and no workspace dependencies. The shapes
 * live in `./database.types.ts` in `supabase gen types` format; regenerate
 * with `bun run db:types` after migration changes. The drift guard
 * `bun run check:database-types` runs in CI via `bun run lint`.
 */
export type {
  Database,
  Enums,
  Json,
  Tables,
  TablesInsert,
  TablesUpdate,
} from "./database.types";

import type { Tables } from "./database.types";

/** Row aliases kept for existing callers; prefer `Tables<"...">` in new code. */
export type ReadingDayRow = Tables<"reading_days">;
export type LearningPlanEnrollmentRow = Tables<"learning_plan_enrollments">;
