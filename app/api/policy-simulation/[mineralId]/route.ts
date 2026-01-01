import { type NextRequest, NextResponse } from "next/server"
import { PolicySimulationService } from "@/lib/services/policy-simulation"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const body = await request.json()
    const { mineralId } = await params

    if (body.policies) {
      // Compare multiple policies
      const results = await PolicySimulationService.compareMultiplePolicies(mineralId, body.policies)
      return NextResponse.json({ results })
    } else {
      // Single policy simulation
      const result = await PolicySimulationService.simulatePolicy(mineralId, body.policy)
      return NextResponse.json({ result })
    }
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const history = await PolicySimulationService.getSimulationHistory(mineralId)
    return NextResponse.json({ history })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
