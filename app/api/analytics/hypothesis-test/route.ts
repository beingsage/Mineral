import { type NextRequest, NextResponse } from "next/server"
import { AnalyticsService } from "@/lib/services/analytics"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { mineralId, startDate, endDate, hypothesisType } = body

    if (!mineralId || !startDate || !endDate || !hypothesisType) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const service = new AnalyticsService()
    const result = await service.testTrendSignificance(
      mineralId,
      new Date(startDate),
      new Date(endDate),
      hypothesisType,
    )

    return NextResponse.json({ result })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
