import { type NextRequest, NextResponse } from "next/server"
import { PolicyBackEvaluationService } from "@/lib/services/policy-backevaluation"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const policyConfig = await request.json()
    const service = new PolicyBackEvaluationService()
    const { mineralId } = await params
    const result = await service.backtestPolicy(mineralId, policyConfig)
    return NextResponse.json({ result })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
