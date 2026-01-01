import { type NextRequest, NextResponse } from "next/server"
import { TradeAnomalyDetectionService } from "@/lib/services/trade-anomaly-detection"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { startDate, endDate } = await request.json()
    const { mineralId } = await params
    const report = await TradeAnomalyDetectionService.detectAnomalies(mineralId, new Date(startDate), new Date(endDate))
    return NextResponse.json({ report })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const reports = await TradeAnomalyDetectionService.getRecentReports(mineralId)
    return NextResponse.json({ reports })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
