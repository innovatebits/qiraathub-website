/**
 * Release version, mirrored from the root package.json (single source of truth).
 * `bun run check:version` fails CI if this drifts from the root version.
 * Used for the health endpoint, error-tracking release tags, and the
 * service-worker cache version.
 */
export const APP_VERSION = "0.5.2";
