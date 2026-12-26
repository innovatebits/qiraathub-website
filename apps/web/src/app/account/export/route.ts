import { NextResponse } from "next/server";
import { buildAccountExport, exportFileName } from "../../../lib/auth/account-export";
import { isSupabaseConfigured } from "../../../lib/supabase/env";
import { createClient } from "../../../lib/supabase/server";
import { checkRateLimit } from "../../../lib/platform/rate-limit";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 1000;
const MAX_PAGES = 20;

const privateHeaders = { "Cache-Control": "no-store, private" };

export async function GET() {
  if (!isSupabaseConfigured()) {
    return new NextResponse(null, { status: 404, headers: privateHeaders });
  }

  const client = await createClient();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Sign in to export your data." }, { status: 401, headers: privateHeaders });
  }
  const user = authData.user;
  const limit = checkRateLimit("export", user.id);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many exports right now. Please try again later." },
      {
        status: 429,
        headers: { ...privateHeaders, "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  // Row level security limits every query to the signed-in user's own records.
  async function fetchAll(table: "bookmarks" | "user_notes") {
    const rows = [];
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const { data, error } = await client
        .from(table)
        .select("*")
        .eq("is_deleted", false)
        .order("created_at", { ascending: true })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
      if (error) throw new Error("EXPORT_FAILED");
      rows.push(...(data ?? []));
      if (!data || data.length < PAGE_SIZE) break;
    }
    return rows;
  }

  // Tables without soft-delete flags (reading history, learning plans).
  async function fetchPlain(table: "reading_days" | "learning_plan_enrollments") {
    const order = table === "reading_days" ? "day" : "started_at";
    const rows = [];
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const { data, error } = await client
        .from(table)
        .select("*")
        .order(order, { ascending: true })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
      if (error) throw new Error("EXPORT_FAILED");
      rows.push(...(data ?? []));
      if (!data || data.length < PAGE_SIZE) break;
    }
    return rows;
  }

  try {
    const [profile, progress, bookmarks, notes, readingDays, learningPlans] = await Promise.all([
      client.from("profiles").select("*").maybeSingle(),
      client.from("reading_progress").select("*").maybeSingle(),
      fetchAll("bookmarks"),
      fetchAll("user_notes"),
      fetchPlain("reading_days"),
      fetchPlain("learning_plan_enrollments"),
    ]);
    if (profile.error || progress.error) throw new Error("EXPORT_FAILED");

    const exportedAt = new Date();
    const body = buildAccountExport({
      user: { id: user.id, email: user.email ?? null },
      profile: profile.data,
      progress: progress.data,
      bookmarks: bookmarks as never,
      notes: notes as never,
      readingDays: readingDays as never,
      learningPlans: learningPlans as never,
      exportedAt,
    });

    return new NextResponse(JSON.stringify(body, null, 2), {
      status: 200,
      headers: {
        ...privateHeaders,
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${exportFileName(exportedAt)}"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "We could not export your data. Please try again." }, { status: 500, headers: privateHeaders });
  }
}
