import { NextResponse } from "next/server"
import { RiskEngine } from "@/lib/services/risk-engine"

const riskEngine = new RiskEngine()

export async function GET(request: Request, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const risk = await riskEngine.getLatestRisk(mineralId)

    if (!risk) {
      return NextResponse.json({ error: "No risk data available" }, { status: 404 })
    }

    return NextResponse.json({ risk })
  } catch (error) {
    console.error("[v0] Error fetching risk data:", error)
    return NextResponse.json({ error: "Failed to fetch risk data" }, { status: 500 })
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { date } = await request.json()
    const analysisDate = date ? new Date(date) : new Date()

    const { mineralId } = await params

    const risk = await riskEngine.generateSupplyRisk(mineralId, analysisDate)

    return NextResponse.json({ risk }, { status: 201 })
  } catch (error) {
    console.error("[v0] Error generating risk:", error)
    return NextResponse.json({ error: "Failed to generate risk analysis" }, { status: 500 })
  }
}
