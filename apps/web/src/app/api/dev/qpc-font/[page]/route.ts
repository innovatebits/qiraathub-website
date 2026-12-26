import { isValidMushafPage, readDevFont } from "@/lib/reader/dev-mushaf";

export const dynamic = "force-dynamic";

/** Development-only: serves a QPC V2 page font from the git-ignored `.staging/` folder. */
export async function GET(_request: Request, context: { params: Promise<{ page: string }> }) {
  const { page } = await context.params;
  const pageNumber = Number(page);
  const font = isValidMushafPage(pageNumber) ? readDevFont(pageNumber) : null;
  if (!font) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(font), {
    headers: { "Content-Type": "font/woff2", "Cache-Control": "no-store" },
  });
}
