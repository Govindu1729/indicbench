import { NextRequest, NextResponse } from "next/server";
import { getBenchmarks } from "@/lib/data";
import { checkReadRateLimit } from "@/lib/api-gate";

export async function GET(request: NextRequest) {
  try {
    // Optional API-key tier; anonymous clients keep a lower limit
    const gate = await checkReadRateLimit(request, "benchmarks");
    if (!gate.allowed) return gate.response!;

    const data = await getBenchmarks();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Benchmarks API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch benchmarks data" },
      { status: 500 }
    );
  }
}