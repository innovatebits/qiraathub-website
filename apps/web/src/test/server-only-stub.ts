// Vitest stand-in for the `server-only` package: its real entry throws outside
// a React Server Component environment, which unit tests are not. The guard
// still applies in Next builds, where the package resolves normally.
export {};
