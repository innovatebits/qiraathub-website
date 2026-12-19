import { describe, expect, it, vi } from "vitest";
import { POST } from "./route";

function post(body: unknown) {
  return POST(
    new Request("https://qiraathub.test/api/client-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

describe("POST /api/client-error", () => {
  it("accepts a well-formed report", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = await post({ name: "Error", message: "boom", digest: "d1", path: "/surah/1" });
    expect(response.status).toBe(204);
  });

  it("rejects malformed reports", async () => {
    expect((await post({ name: "Error" })).status).toBe(400);
    expect((await post({ name: "E", message: "m", path: "https://evil.test/" })).status).toBe(400);
  });
});
