import { NextRequest, NextResponse } from "next/server";
import { getLeaderboard, parsePagination } from "@/lib/data";
import { checkReadRateLimit } from "@/lib/api-gate";

export async function GET(request: NextRequest) {
  try {
    // Optional API-key tier; anonymous clients keep a lower limit
    const gate = await checkReadRateLimit(request, "leaderboard");
    if (!gate.allowed) return gate.response!;

    const { searchParams } = new URL(request.url);
    const categoryFilter = searchParams.get("category") ?? undefined;
    const pagination = parsePagination(searchParams);

    const data = await getLeaderboard({
      category: categoryFilter,
      pagination,
    });

    return NextResponse.json(data);
  } catch (error) {
    console.error("Leaderboard API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch leaderboard data" },
      { status: 500 }
    );
  }
}