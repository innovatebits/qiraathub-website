import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimitByIp } from "@/lib/platform/client-ip";
import { captureError } from "@/lib/platform/observability";

export const dynamic = "force-dynamic";

const reportSchema = z.object({
  name: z.string().max(64),
  message: z.string().max(300),
  digest: z.string().max(128).nullable().optional(),
  path: z.string().max(200).startsWith("/"),
});

/** Intake for error-boundary reports; see lib/platform/report-client-error.ts. */
export async function POST(request: Request) {
  const limit = await rateLimitByIp("clientError");
  if (!limit.allowed) {
    return new NextResponse(null, {
      status: 429,
      headers: { "Retry-After": String(limit.retryAfterSeconds) },
    });
  }

  const parsed = reportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  await captureError({
    event: "client.error_boundary",
    message: `${parsed.data.name}: ${parsed.data.message}`,
    path: parsed.data.path,
    digest: parsed.data.digest ?? undefined,
    requestId: request.headers.get("x-request-id") ?? undefined,
  });
  return new NextResponse(null, { status: 204 });
}
