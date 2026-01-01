import { type NextRequest, NextResponse } from "next/server"
import { EpistemicEngine } from "@/lib/services/epistemic-engine"

const epistemicEngine = new EpistemicEngine()

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const decisionType = searchParams.get("type") || "forecast"
    const startDate = new Date(searchParams.get("start") || Date.now() - 365 * 24 * 60 * 60 * 1000)
    const endDate = new Date(searchParams.get("end") || Date.now())

    const memory = await epistemicEngine.queryInstitutionalMemory(decisionType, {
      start: startDate,
      end: endDate,
    })

    return NextResponse.json(memory)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
