import { type NextRequest, NextResponse } from "next/server"
import { EpistemicEngine } from "@/lib/services/epistemic-engine"

const epistemicEngine = new EpistemicEngine()

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const collection = searchParams.get("collection") || "trade_data"
    const startDate = new Date(searchParams.get("start") || Date.now() - 90 * 24 * 60 * 60 * 1000)
    const endDate = new Date(searchParams.get("end") || Date.now())

    const quality = await epistemicEngine.assessDataQuality(collection, {
      start: startDate,
      end: endDate,
    })

    return NextResponse.json(quality)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
