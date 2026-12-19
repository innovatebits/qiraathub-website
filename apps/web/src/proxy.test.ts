import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const getUserMock = vi.fn(async () => ({ data: { user: null }, error: null }));
let setAllCookies: ((cookies: { name: string; value: string; options?: object }[]) => void) | null =
  null;

vi.mock("@supabase/ssr", () => ({
  createServerClient: (
    _url: string,
    _key: string,
    options: { cookies: { setAll: typeof setAllCookies } },
  ) => {
    setAllCookies = options.cookies.setAll;
    return { auth: { getUser: getUserMock } };
  },
}));

describe("public Surah header artwork access", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("returns not found only when the artwork flags are disabled", async () => {
    vi.stubEnv("NEXT_PUBLIC_TEST_FEATURES", "mushafLayout,surahHeaders");
    vi.resetModules();
    const { proxy } = await import("./proxy");

    const response = await proxy(
      new NextRequest("https://qiraathub.test/surah-headers/surah-002.svg"),
    );
    const optimizedImageResponse = await proxy(
      new NextRequest(
        "https://qiraathub.test/_next/image?url=%2Fsurah-headers%2Fsurah-002.svg&w=384&q=75",
      ),
    );
    const malformedImageResponse = await proxy(
      new NextRequest(
        "https://qiraathub.test/_next/image?url=http%3A%2F%2F%5B",
      ),
    );

    expect(response.status).toBe(200);
    expect(optimizedImageResponse.status).toBe(200);
    expect(malformedImageResponse.status).toBe(200);
  });

  it("never serves the per-surah Quran data files publicly", async () => {
    vi.resetModules();
    const { proxy, config } = await import("./proxy");

    for (const path of ["/_quran-data/surah/2.json", "/_quran-data/search.json", "/_quran-data/tafsir/1.json"]) {
      expect((await proxy(new NextRequest(`https://qiraathub.test${path}`))).status, path).toBe(404);
    }
    expect(config.matcher).toContain("/_quran-data/:path*");
  });
});

describe("session refresh in proxy", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    getUserMock.mockClear();
    setAllCookies = null;
  });

  function configureSupabase() {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publishable-key");
  }

  it("skips refresh for guests without an auth cookie", async () => {
    configureSupabase();
    vi.resetModules();
    const { proxy } = await import("./proxy");

    const response = await proxy(new NextRequest("https://qiraathub.test/surah/1"));

    expect(response.status).toBe(200);
    expect(getUserMock).not.toHaveBeenCalled();
    expect(response.headers.get("x-request-id")).toBeTruthy();
  });

  it("refreshes and writes rotated cookies for signed-in requests", async () => {
    configureSupabase();
    getUserMock.mockImplementation(async () => {
      setAllCookies?.([
        { name: "sb-project-auth-token", value: "rotated", options: { path: "/" } },
      ]);
      return { data: { user: null }, error: null };
    });
    vi.resetModules();
    const { proxy } = await import("./proxy");

    const request = new NextRequest("https://qiraathub.test/account", {
      headers: { cookie: "sb-project-auth-token=stale" },
    });
    const response = await proxy(request);

    expect(getUserMock).toHaveBeenCalledOnce();
    expect(response.cookies.get("sb-project-auth-token")?.value).toBe("rotated");
  });

  it("fails open when refresh throws", async () => {
    configureSupabase();
    getUserMock.mockRejectedValue(new Error("auth down"));
    vi.resetModules();
    const { proxy } = await import("./proxy");

    const request = new NextRequest("https://qiraathub.test/surah/1", {
      headers: { cookie: "sb-project-auth-token=stale" },
    });
    const response = await proxy(request);

    expect(response.status).toBe(200);
  });
});
