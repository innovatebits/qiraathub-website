import { NextResponse } from "next/server";
import { getFeatureAvailability } from "../../../lib/features/feature-availability";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    { available: getFeatureAvailability().offline },
    { headers: { "Cache-Control": "no-store" } },
  );
}
