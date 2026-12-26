import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "../../proxy";

const appDirectory = fileURLToPath(new URL("../../app", import.meta.url));

/** Routes that must work for a guest with no session and no Supabase (ADR-001). */
const publicRoutes = [
  "page.tsx",
  "quran",
  "surah",
  "juz",
  "search",
  "privacy",
  "terms",
  "cookies",
  "disclaimer",
  "layout.tsx",
  "not-found.tsx",
];

const forbiddenImports = [
  "@/lib/supabase/server",
  "@/lib/supabase/require-user",
  "@/lib/personal-data",
  "@/app/actions/",
];

function sourceFiles(path: string): string[] {
  if (!existsSync(path)) return [];
  if (statSync(path).isFile()) return /\.(ts|tsx)$/u.test(path) && !/\.test\./u.test(path) ? [path] : [];
  return readdirSync(path).flatMap((entry) => sourceFiles(join(path, entry)));
}

describe("guest-first public routes", () => {
  it("do not import server-side Supabase, session or personal-data modules", () => {
    const files = publicRoutes.flatMap((route) => sourceFiles(join(appDirectory, route)));
    expect(files.length).toBeGreaterThan(5);

    const violations = files.flatMap((file) => {
      const source = readFileSync(file, "utf8");
      return forbiddenImports.filter((specifier) => source.includes(specifier)).map((specifier) => `${file}: ${specifier}`);
    });

    expect(violations).toEqual([]);
  });

  it("are not redirected or blocked by the request proxy without a session", async () => {
    for (const path of ["/", "/quran", "/surah/1", "/juz/1", "/search?q=mercy", "/privacy"]) {
      const response = await proxy(new NextRequest(`https://app.example.test${path}`));
      expect(response.status, path).toBe(200);
      expect(response.headers.get("location"), path).toBeNull();
    }
  });
});
