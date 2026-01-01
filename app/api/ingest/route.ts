import { NextResponse } from "next/server"
import { IngestionService } from "@/lib/services/ingestion"

// Lazy initialization to avoid MongoDB connection during build
let ingestionService: IngestionService | null = null

function getIngestionService(): IngestionService {
  if (!ingestionService) {
    ingestionService = new IngestionService()
  }
  return ingestionService
}

export async function POST(request: Request) {
  try {
    const { source, records, batchId } = await request.json()

    if (!source || !records || !Array.isArray(records)) {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
    }

    let result

    switch (source) {
      case "dgcis":
        result = await getIngestionService().ingestDGCISData(records, batchId || `dgcis-${Date.now()}`)
        break
      case "ibm":
        result = await getIngestionService().ingestIBMData(records, batchId || `ibm-${Date.now()}`)
        break
      case "tradestat":
        result = await getIngestionService().ingestTradeStat(records, batchId || `tradestat-${Date.now()}`)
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

    const stats = await getIngestionService().getIngestionStats(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    )

    return NextResponse.json(stats)
  } catch (error) {
    console.error("[v0] Error fetching ingestion stats:", error)
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 })
  }
}
