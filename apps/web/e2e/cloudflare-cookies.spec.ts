import { expect, test } from "@playwright/test";

const routes = ["/", "/quran", "/juz", "/surah/1"];

test("Cloudflare preview serves cookie-free and cookie-bearing requests", async ({ request }) => {
  for (const route of routes) {
    const cookieFreeResponse = await request.get(route);
    expect(cookieFreeResponse.status(), `${route} without Cookie`).toBe(200);

    const cookieResponse = await request.get(route, {
      headers: { Cookie: "qiraathub-diagnostic=1" },
    });
    expect(cookieResponse.status(), `${route} with Cookie`).toBe(200);
  }
});
