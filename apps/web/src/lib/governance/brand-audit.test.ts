import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC_ROOT = path.resolve(__dirname, "../..");

const ALLOWED_SOURCE_FILES = new Set(["lib/site/site-identity.ts", "lib/site/site-config.ts"]);

/**
 * Technical identifiers that intentionally remain stable across product rebrands (ADR-011).
 * Do NOT add user-facing copy here; route user-facing text through siteConfig instead.
 */
const ALLOWED_TECHNICAL_PATTERNS: readonly RegExp[] = [
  /@qiraathub\/[a-z-]+/g,
  /qiraathub-contact/g,
  /qiraathub-reader-preferences-v1/g,
  /qiraathub-reader-preferences-change/g,
  // Device-local reader display keys: stable technical identifiers, not user-facing copy.
  /qiraathub-reader-display-v1/g,
  /qiraathub-locale-prompt-dismissed-v1/g,
  /qiraathub-reader-display-change/g,
  /qiraathub-account-export-v1/g,
  /qiraathub-export-/g,
  /qiraathub:announcement-dismissed/g,
  /qiraathub-offline-v1/g,
  /X-Qiraathub-Cache/g,
  /hasQiraathubWorker/g,
];

const FORBIDDEN_USER_FACING_PATTERNS: readonly { label: string; regex: RegExp }[] = [
  { label: "brand name literal", regex: /qiraat\s*hub/i },
  { label: "canonical domain literal", regex: /qiraathub\.app/i },
  { label: "legacy tagline literal", regex: /read,\s*listen,\s*understand/i },
  { label: "tagline literal", regex: /read\s*·\s*listen\s*·\s*understand/i },
];

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (/\.(ts|tsx)$/u.test(entry.name) && !/\.test\.(ts|tsx)$/u.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("brand duplication guard", () => {
  it("prevents hardcoded user-facing brand, domain, or tagline literals outside central config", () => {
    const violations: string[] = [];

    for (const filePath of collectSourceFiles(SRC_ROOT)) {
      const relPath = path.relative(SRC_ROOT, filePath).replaceAll("\\", "/");
      if (ALLOWED_SOURCE_FILES.has(relPath)) continue;

      const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/u);
      lines.forEach((rawLine, index) => {
        let line = rawLine;
        for (const technical of ALLOWED_TECHNICAL_PATTERNS) {
          line = line.replace(technical, "");
        }
        for (const { label, regex } of FORBIDDEN_USER_FACING_PATTERNS) {
          if (regex.test(line)) {
            violations.push(`${relPath}:${index + 1} (${label}): ${rawLine.trim()}`);
          }
        }
      });
    }

    expect(violations).toEqual([]);
  });
});
