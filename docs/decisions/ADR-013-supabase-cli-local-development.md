# ADR-013: Supabase CLI-managed local development containers

- **Status:** Accepted
- **Date:** 2026-12-05
- **Decision owner:** QiraatHub product owner
- **Related issues:** #104, #65, #64, #103
- **Related documents:** [Architecture](../architecture.md), [Docker and Supabase local development](../development/docker-local-development.md)

## Context

QiraatHub is a Bun-workspace monorepo with a Next.js application, Supabase Auth/PostgreSQL integration, an existing `supabase/config.toml`, committed migrations and pgTAP tests. The repository previously lacked a standardized, reproducible local container workflow.

The development environment must be inexpensive, reproducible and isolated from hosted Supabase projects. Public Quran reading and canonical Quran content must not depend on local or hosted Supabase availability.

There are two separate concerns:
- Supabase's local services need a container runtime and a consistent lifecycle.
- The Next.js developer server benefits from host-run Bun and native hot reload.

Maintaining both a custom Compose definition for Supabase internals and the Supabase CLI would duplicate service versions, configuration, networking and lifecycle management.

## Decision

1. Use Docker Desktop (Windows with WSL2 backend supported) or a compatible Docker API runtime for local Supabase.
2. Use the project-scoped Supabase CLI to start, stop, inspect and test the local Supabase stack. Reuse the existing `supabase/config.toml`; do not reinitialize or replace it.
3. Run Next.js on the host using Bun during normal development.
4. Do not create a parallel Compose stack for Supabase Postgres, Auth, REST, Studio or other managed local services.
5. Defer a custom Next.js Dockerfile/Compose service until a demonstrated requirement exists (for example, CI parity or a container-only development environment).
6. Keep local environment values in `apps/web/.env.local`, sourced from local CLI status output. Never use hosted project credentials for the local stack.
7. Keep local database lifecycle commands local by default; never link or mutate a hosted project as part of routine onboarding.
8. Preserve the guest-first invariant: public Quran reading and versioned Quran content must work without Supabase running.

Supabase CLI 3.4.0 is a root devDependency with a committed lockfile, the root scripts run the locked binary, and CI installs the same version (#104). CLI upgrades must be reviewed and pinned deliberately.

## Alternatives considered

### A. Hand-maintained Docker Compose for all Supabase services

Rejected. Supabase CLI already owns the local service composition and configuration. Duplicating it risks version drift, missing service configuration, incorrect health dependencies and conflicting ports.

### B. Docker Compose for the web app and Supabase CLI for the backend

Deferred. Containerizing Next.js introduces a second network perspective: browser requests need a host-reachable Supabase URL, while the container server needs a container/host-reachable URL. This is solvable, but not justified for the current host-based developer workflow.

### C. Run Next.js and Supabase entirely on the host without Docker

Rejected as the default. The supported local Supabase stack requires a container runtime; running only the web app on the host is simpler and still gives hot reload.

### D. Use the hosted Supabase Free project for day-to-day development

Rejected. It couples local iteration and test data to a hosted project, increases risk of accidental production-like data changes, consumes quotas and makes development dependent on hosted availability. Local database tests must run against the local stack.

## Consequences

### Positive

- One supported lifecycle for Supabase local containers.
- Migrations and pgTAP tests can run without hosted credentials.
- Fast Next.js hot reload remains available on the host.
- Fewer custom infrastructure files and less duplicated configuration.
- Clear separation between local, hosted and production environments.

### Trade-offs

- Developers must install and start Docker Desktop (or a compatible runtime) before using local Supabase features.
- First start downloads container images and consumes local disk, memory and CPU.
- The local Supabase stack is not identical to every hosted provider configuration; hosted OAuth, SMTP and edge configuration still need separate release verification.
- CLI version upgrades require compatibility review and local test runs.
- A future containerized Next.js workflow will need explicit browser/server URL handling.

## Security and operational constraints

- Never commit local env files, secrets, service-role keys or hosted credentials.
- Never expose local Supabase services to an untrusted network.
- Never seed from real user data.
- Treat local database reset as destructive to local data only.
- Local data is not a backup; hosted backup/restore obligations remain governed by ADR-012, #75 and #103.
- Docker availability must not become a dependency of public guest Quran reading.

## Verification required

Implementation and verification evidence is tracked by #104. Acceptance requires a clean-clone setup, local service startup, migration reset, pgTAP execution, app smoke tests, local auth-email inspection and a guest-reader check with Supabase stopped. This ADR records the architecture decision; it does not claim those tests have already passed.


## Supabase CLI version policy (2026-12-05)

The project pins Supabase CLI **3.4.0** as the common local-development and CI target: a root development dependency, a committed Bun lockfile, and `supabase/setup-cli@v3` pinned to the same version in CI (done in #104). Do not let local and CI versions drift.

The repository retains `supabase/config.toml`. Supabase CLI 3.4.0 continues to support TOML, so converting the configuration format is not part of this decision. Before accepting the alignment, test the v3 major-version changes against the existing commands/config: local-vs-remote command targeting, confirmation requirements for hosted changes, environment/config precedence, pg-delta behavior for any schema diff commands, removed flags/config keys, and local SMTP config compatibility. The current config has no legacy `[inbucket]` section. CI must use only local services and must not receive hosted credentials.

Dependency and CI alignment is done (#104). The v3 breaking-change review is recorded in `docs/development/docker-local-development.md` (2026-12-08); it found one deprecated config key (`[auth.email] enable_signup`). That key is now replaced by the equivalent `[auth.email] enabled = true` (#161, 2026-12-12), so the local config works unchanged on CLI v4. The project keeps no "no new sign-ups" mode; a future one must use `[auth] enable_signup` and is recorded in the review table.
