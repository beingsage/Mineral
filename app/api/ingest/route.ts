import { NextResponse } from "next/server"
import { IngestionService } from "@/lib/services/ingestion"

const ingestionService = new IngestionService()

export async function POST(request: Request) {
  try {
    const { source, records, batchId } = await request.json()

    if (!source || !records || !Array.isArray(records)) {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
    }

    let result

    switch (source) {
      case "dgcis":
        result = await ingestionService.ingestDGCISData(records, batchId || `dgcis-${Date.now()}`)
        break
      case "ibm":
        result = await ingestionService.ingestIBMData(records, batchId || `ibm-${Date.now()}`)
        break
      case "tradestat":
        result = await ingestionService.ingestTradeStat(records, batchId || `tradestat-${Date.now()}`)
        break
      default:
        return NextResponse.json({ error: "Invalid source" }, { status: 400 })
    }

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error("[v0] Error ingesting data:", error)
    return NextResponse.json({ error: "Failed to ingest data" }, { status: 500 })
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")

    const stats = await ingestionService.getIngestionStats(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    )

    return NextResponse.json(stats)
  } catch (error) {
    console.error("[v0] Error fetching ingestion stats:", error)
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 })
  }
}
