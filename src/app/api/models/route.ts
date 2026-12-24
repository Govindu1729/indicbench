import { NextRequest, NextResponse } from "next/server";
import { getModels, parsePagination } from "@/lib/data";
import { checkReadRateLimit } from "@/lib/api-gate";

export async function GET(request: NextRequest) {
  try {
    // Optional API-key tier; anonymous clients keep a lower limit
    const gate = await checkReadRateLimit(request, "models");
    if (!gate.allowed) return gate.response!;

    const { searchParams } = new URL(request.url);
    const pagination = parsePagination(searchParams, {
      limit: 100,
      maxLimit: 200,
    });

    const data = await getModels({ pagination });
    return NextResponse.json(data);
  } catch (error) {
    console.error("Models API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch models data" },
      { status: 500 }
    );
  }
}