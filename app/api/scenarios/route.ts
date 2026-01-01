import { NextResponse } from "next/server"
import { ScenarioEngine } from "@/lib/services/scenario-engine"

const scenarioEngine = new ScenarioEngine()

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const mineralId = searchParams.get("mineralId")

    const scenarios = await scenarioEngine.getAllScenarios(mineralId || undefined)

    return NextResponse.json({ scenarios })
  } catch (error) {
    console.error("[v0] Error fetching scenarios:", error)
    return NextResponse.json({ error: "Failed to fetch scenarios" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, description, createdBy, mineralId, baseForecastId, assumptions } = body

    const scenario = await scenarioEngine.createScenario(
      name,
      description,
      createdBy,
      mineralId,
      baseForecastId,
      assumptions,
    )

    return NextResponse.json({ scenario }, { status: 201 })
  } catch (error) {
    console.error("[v0] Error creating scenario:", error)
    return NextResponse.json({ error: "Failed to create scenario" }, { status: 500 })
  }
}
