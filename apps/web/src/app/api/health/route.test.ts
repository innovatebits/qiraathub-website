import { describe, expect, it } from "vitest";
import { APP_VERSION } from "@/lib/platform/version";
import { GET } from "./route";

describe("GET /api/health", () => {
  it("reports ok with the release version and no-store", async () => {
    const response = GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = (await response.json()) as { status: string; version: string };
    expect(body).toMatchObject({ status: "ok", version: APP_VERSION });
  });
});
