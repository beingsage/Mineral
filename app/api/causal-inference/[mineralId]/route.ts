import { type NextRequest, NextResponse } from "next/server"
import { CausalInferenceService } from "@/lib/services/causal-inference"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { outcome, treatments } = await request.json()

    if (!outcome || !treatments) {
      return NextResponse.json({ error: "outcome and treatments required" }, { status: 400 })
    }

    const { mineralId } = await params
    const result = await CausalInferenceService.analyzeCausalEffects(mineralId, outcome, treatments)
    return NextResponse.json({ result })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
