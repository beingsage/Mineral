import { type NextRequest, NextResponse } from "next/server"
import { CriticalityScoringService } from "@/lib/services/criticality-scoring"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const score = await CriticalityScoringService.calculateCriticalityScore(mineralId)
    return NextResponse.json({ score })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const history = await CriticalityScoringService.getScoreHistory(mineralId)
    return NextResponse.json({ history })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
