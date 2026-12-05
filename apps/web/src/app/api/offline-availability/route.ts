import { NextResponse } from "next/server";
import { getFeatureAvailability } from "../../../lib/feature-availability";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    { available: getFeatureAvailability().offline },
    { headers: { "Cache-Control": "no-store" } },
  );
}
