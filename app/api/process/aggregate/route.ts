import { NextResponse } from "next/server"
import { DataProcessingService } from "@/lib/services/data-processing"

const processingService = new DataProcessingService()

export async function POST(request: Request) {
  try {
    const { mineralId, startDate, endDate, level } = await request.json()

    if (!mineralId || !startDate || !endDate || !level) {
      return NextResponse.json({ error: "Missing required parameters" }, { status: 400 })
    }

    const datasets = await processingService.aggregateTradeData(
      mineralId,
      new Date(startDate),
      new Date(endDate),
      level,
    )

    return NextResponse.json({ datasets })
  } catch (error) {
    console.error("[v0] Error processing data:", error)
    return NextResponse.json({ error: "Failed to process data" }, { status: 500 })
  }
}
