import { NextResponse } from "next/server"
import { AnalyticsService } from "@/lib/services/analytics"

const analyticsService = new AnalyticsService()

export async function POST(request: Request, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { startDate, endDate, period } = await request.json()

    const { mineralId } = await params
    const analysis = await analyticsService.analyzeTrend(mineralId, new Date(startDate), new Date(endDate), period || "monthly")

    return NextResponse.json({ analysis })
  } catch (error) {
    console.error("[v0] Error analyzing trend:", error)
    return NextResponse.json({ error: "Failed to analyze trend" }, { status: 500 })
  }
}
