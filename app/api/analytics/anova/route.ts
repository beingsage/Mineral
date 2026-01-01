import { type NextRequest, NextResponse } from "next/server"
import { AnalyticsService } from "@/lib/services/analytics"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { mineralId, countries, startDate, endDate } = body

    if (!mineralId || !countries || !startDate || !endDate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const service = new AnalyticsService()
    const result = await service.performANOVA(mineralId, countries, new Date(startDate), new Date(endDate))

    return NextResponse.json({ result })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
