import { NextResponse } from "next/server"
import { GeopoliticalCascadeService } from "@/lib/services/geopolitical-cascade"

const cascadeService = new GeopoliticalCascadeService()

export async function POST(request: Request) {
  try {
    const { trigger_country, event_type, severity, affected_minerals } = await request.json()

    const cascade = await cascadeService.analyzeGeopoliticalCascade(
      trigger_country,
      event_type,
      severity,
      affected_minerals,
    )

    return NextResponse.json({ cascade }, { status: 201 })
  } catch (error) {
    console.error("[v0] Error analyzing cascade:", error)
    return NextResponse.json({ error: "Failed to analyze geopolitical cascade" }, { status: 500 })
  }
}
