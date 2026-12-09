import { NextResponse } from "next/server";
import { getBenchmarks } from "@/lib/data";

export async function GET() {
  try {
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