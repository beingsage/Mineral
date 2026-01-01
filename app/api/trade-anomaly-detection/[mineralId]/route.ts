import { TradeAnomalyDetectionService } from "@/lib/services/trade-anomaly-detection"
import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const startDate = request.nextUrl.searchParams.get("startDate")
    const endDate = request.nextUrl.searchParams.get("endDate")

    const start = startDate
      ? new Date(startDate)
      : (() => {
          const d = new Date()
          d.setMonth(d.getMonth() - 3)
          return d
        })()
    const end = endDate ? new Date(endDate) : new Date()

    const { mineralId } = await params
    const report = await TradeAnomalyDetectionService.detectAnomalies(mineralId, start, end)

    return NextResponse.json({ report })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
