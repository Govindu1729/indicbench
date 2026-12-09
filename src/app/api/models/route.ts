import { NextRequest, NextResponse } from "next/server";
import { getModels, parsePagination } from "@/lib/data";

export async function GET(request: NextRequest) {
  try {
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