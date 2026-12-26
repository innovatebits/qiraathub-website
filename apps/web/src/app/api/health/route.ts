import { NextResponse } from "next/server";
import { APP_VERSION } from "@/lib/platform/version";

export const dynamic = "force-dynamic";

/**
 * Uptime/health probe (Phase 2C): proves the Worker is serving and reports
 * the release version. Deliberately dependency-free — a Supabase outage
 * must not make the reader look down; dependency health belongs in logs.
 */
export function GET() {
  return NextResponse.json(
    { status: "ok", version: APP_VERSION, time: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
