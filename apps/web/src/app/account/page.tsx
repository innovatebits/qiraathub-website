import { redirect } from "next/navigation";

/** The account page moved to /profile. Kept so old links, bookmarks and auth redirects keep working. */
export default async function AccountRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const key of ["error", "notice"]) {
    const value = params[key];
    if (typeof value === "string") query.set(key, value);
  }
  const suffix = query.toString();
  redirect(suffix ? `/profile?${suffix}` : "/profile");
}
