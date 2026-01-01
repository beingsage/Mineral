import { type NextRequest, NextResponse } from "next/server"
import { EpistemicEngine } from "@/lib/services/epistemic-engine"

const epistemicEngine = new EpistemicEngine()

export async function GET(request: NextRequest, { params }: { params: Promise<{ decisionId: string }> }) {
  try {
    const { decisionId } = await params
    const trail = await epistemicEngine.getDecisionTrail(decisionId)

    if (!trail) {
      return NextResponse.json({ error: "Decision not found" }, { status: 404 })
    }

    return NextResponse.json(trail)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
