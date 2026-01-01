import { NextResponse } from "next/server"
import { DataProcessingService } from "@/lib/services/data-processing"

const processingService = new DataProcessingService()

export async function POST(request: Request) {
  try {
    const { mineralId, targetUnit } = await request.json()

    if (!mineralId || !targetUnit) {
      return NextResponse.json({ error: "Missing required parameters" }, { status: 400 })
    }

    const updated = await processingService.normalizeUnits(mineralId, targetUnit)

    return NextResponse.json({ updated })
  } catch (error) {
    console.error("[v0] Error normalizing units:", error)
    return NextResponse.json({ error: "Failed to normalize units" }, { status: 500 })
  }
}
