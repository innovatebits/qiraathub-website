import { describe, expect, it, vi } from "vitest";
import {
  hashClient,
  parseContactForm,
  resolveContactHashSalt,
  turnstileHostnames,
  verifyTurnstile,
} from "./contact";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

const valid = {
  category: "quran-text",
  surah: "2",
  ayah: "255",
  edition: "",
  message: "There is a possible typo here.",
  email: "",
};

describe("parseContactForm", () => {
  it("accepts a valid report and normalises empty optionals to null", () => {
    const result = parseContactForm(form(valid));
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toMatchObject({
        category: "quran-text",
        surah: 2,
        ayah: 255,
        edition: null,
        email: null,
      });
    }
  });

  it("accepts a message with no location", () => {
    const result = parseContactForm(form({ ...valid, surah: "", ayah: "" }));
    expect(result.success).toBe(true);
    if (result.success)
      expect(result.data).toMatchObject({ surah: null, ayah: null });
  });

  it("rejects an unknown category, short message and bad numbers", () => {
    const result = parseContactForm(
      form({
        ...valid,
        category: "spam",
        message: "short",
        surah: "200",
        ayah: "1.5",
      }),
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(Object.keys(result.fieldErrors).sort()).toEqual([
        "ayah",
        "category",
        "message",
        "surah",
      ]);
    }
  });

  it("rejects overlong input and malformed email", () => {
    const result = parseContactForm(
      form({
        ...valid,
        message: "x".repeat(4001),
        email: "nope",
        edition: "e".repeat(121),
      }),
    );
    expect(result.success).toBe(false);
    if (!result.success)
      expect(Object.keys(result.fieldErrors).sort()).toEqual([
        "edition",
        "email",
        "message",
      ]);
  });

  it("treats missing fields as empty rather than throwing", () => {
    expect(parseContactForm(new FormData()).success).toBe(false);
  });
});

describe("hashClient", () => {
  it("returns null without an address and never the raw address", async () => {
    expect(await hashClient(null, "salt")).toBeNull();
    const hash = await hashClient("203.0.113.9", "salt");
    expect(hash).toMatch(/^[0-9a-f]{64}$/u);
    expect(hash).not.toContain("203");
  });

  it("is stable per address and salt but differs across salts", async () => {
    expect(await hashClient("203.0.113.9", "a")).toBe(
      await hashClient("203.0.113.9", "a"),
    );
    expect(await hashClient("203.0.113.9", "a")).not.toBe(
      await hashClient("203.0.113.9", "b"),
    );
  });
});

describe("resolveContactHashSalt", () => {
  it("treats unset, empty, blank and short values as no salt", () => {
    for (const value of [undefined, "", "   ", "short-salt"]) {
      expect(resolveContactHashSalt(value)).toBeNull();
    }
  });

  it("accepts a real secret and trims it", () => {
    expect(resolveContactHashSalt("  0123456789abcdef  ")).toBe(
      "0123456789abcdef",
    );
  });
});

describe("turnstileHostnames", () => {
  it("allows localhost only outside production", () => {
    expect(turnstileHostnames("https://qiraathub.app", "production")).toEqual([
      "qiraathub.app",
      "www.qiraathub.app",
    ]);
    expect(
      turnstileHostnames("https://qiraathub.app", "development"),
    ).toContain("localhost");
  });
});

describe("verifyTurnstile", () => {
  const ok = (success: boolean) =>
    vi.fn(
      async () => new Response(JSON.stringify({ success }), { status: 200 }),
    );

  it("fails closed when the secret is missing", async () => {
    expect(await verifyTurnstile("token", undefined, null, ok(true))).toBe(
      "unavailable",
    );
  });

  it("fails when no token is supplied", async () => {
    expect(await verifyTurnstile("", "secret", null, ok(true))).toBe("failed");
  });

  it("passes only on an explicit success", async () => {
    expect(
      await verifyTurnstile("token", "secret", "203.0.113.9", ok(true)),
    ).toBe("passed");
    expect(await verifyTurnstile("token", "secret", null, ok(false))).toBe(
      "failed",
    );
  });

  it("rejects tokens issued for another action or hostname", async () => {
    const reply = (action: string, hostname: string) =>
      vi.fn(
        async () =>
          new Response(JSON.stringify({ success: true, action, hostname }), {
            status: 200,
          }),
      );
    const expected = {
      action: "contact",
      hostnames: ["qiraathub.app", "www.qiraathub.app"],
    };
    expect(
      await verifyTurnstile(
        "t",
        "s",
        null,
        reply("contact", "qiraathub.app"),
        expected,
      ),
    ).toBe("passed");
    expect(
      await verifyTurnstile(
        "t",
        "s",
        null,
        reply("signup", "qiraathub.app"),
        expected,
      ),
    ).toBe("failed");
    expect(
      await verifyTurnstile(
        "t",
        "s",
        null,
        reply("contact", "evil.example"),
        expected,
      ),
    ).toBe("failed");
    expect(
      await verifyTurnstile("t", "s", null, reply("contact", ""), expected),
    ).toBe("failed");
  });

  it("is unavailable on network errors or non-OK responses", async () => {
    const boom = vi.fn(async () => {
      throw new Error("network");
    });
    expect(await verifyTurnstile("token", "secret", null, boom)).toBe(
      "unavailable",
    );
    const serverError = vi.fn(async () => new Response("", { status: 500 }));
    expect(await verifyTurnstile("token", "secret", null, serverError)).toBe(
      "unavailable",
    );
  });

  it("is unavailable, not passed, when the verification body has an unexpected shape", async () => {
    for (const body of ['"ok"', "null", '{"success":"true"}', '{"hostname":1}']) {
      const reply = vi.fn(async () => new Response(body, { status: 200 }));
      expect(await verifyTurnstile("token", "secret", null, reply)).toBe("unavailable");
    }
  });
});
