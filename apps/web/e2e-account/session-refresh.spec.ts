import { expect, test } from "@playwright/test";
import { seedUsers, signInThroughUi } from "./helpers";

/**
 * Phase 2A: sign-in survives access-token expiry across navigation.
 *
 * The proxy refreshes the Supabase session server-side and writes rotated
 * cookies to the response. This test expires the access token inside the
 * auth cookie (keeping the refresh token valid), then navigates: the user
 * must still be signed in afterwards, with a refreshed cookie. Before the
 * proxy refresh existed, RSC cookie writes were silently dropped.
 */

type SessionCookie = { name: string; value: string };

function decodeSession(cookies: SessionCookie[]): Record<string, unknown> {
  const joined = cookies
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((cookie) => decodeURIComponent(cookie.value))
    .join("");
  const encoded = joined.startsWith("base64-") ? joined.slice("base64-".length) : joined;
  return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as Record<string, unknown>;
}

test("expired access token is refreshed by the proxy across navigation", async ({ page }) => {
  await signInThroughUi(page, seedUsers.a.email, seedUsers.a.password);

  const context = page.context();
  const authCookies = (await context.cookies()).filter((cookie) =>
    /^sb-.+-auth-token(\.\d+)?$/u.test(cookie.name),
  );
  expect(authCookies.length).toBeGreaterThan(0);

  const session = decodeSession(authCookies);
  expect(typeof session.refresh_token).toBe("string");

  // Expire the access token; keep the refresh token so a refresh can succeed.
  const expired = {
    ...session,
    expires_at: Math.floor(Date.now() / 1000) - 3600,
    expires_in: 0,
  };
  const encoded = `base64-${Buffer.from(JSON.stringify(expired), "utf8").toString("base64url")}`;
  const baseName = authCookies[0]!.name.replace(/\.\d+$/u, "");
  await context.clearCookies();
  await context.addCookies([
    {
      name: baseName,
      value: encoded,
      domain: new URL(page.url()).hostname,
      path: "/",
    },
  ]);

  // Soft navigation to an account page: proxy must refresh, not sign out.
  await page.goto("/profile");
  await expect(page.getByRole("main").getByText(seedUsers.a.email).first()).toBeVisible();

  const refreshed = (await context.cookies()).filter((cookie) =>
    /^sb-.+-auth-token(\.\d+)?$/u.test(cookie.name),
  );
  const refreshedSession = decodeSession(refreshed);
  expect(Number(refreshedSession.expires_at)).toBeGreaterThan(Math.floor(Date.now() / 1000));
});
