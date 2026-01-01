import { type NextRequest, NextResponse } from "next/server"
import { MultiModalReportingService } from "@/lib/services/multi-modal-reporting"

export async function POST(request: NextRequest) {
  try {
    const { mineralId, reportType, targetAudience } = await request.json()

    if (!mineralId || !reportType || !targetAudience) {
      return NextResponse.json({ error: "mineralId, reportType, and targetAudience required" }, { status: 400 })
    }

    const report = await MultiModalReportingService.generatePolicyReport(mineralId, reportType, targetAudience)
    return NextResponse.json({ report })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
