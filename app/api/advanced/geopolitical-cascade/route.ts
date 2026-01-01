import { NextResponse } from "next/server"
import { GeopoliticalCascadeService } from "@/lib/services/geopolitical-cascade"

// Lazy initialization to avoid MongoDB connection during build
let cascadeService: GeopoliticalCascadeService | null = null

function getCascadeService(): GeopoliticalCascadeService {
  if (!cascadeService) {
    cascadeService = new GeopoliticalCascadeService()
  }
  return cascadeService
}

export async function POST(request: Request) {
  try {
    const { trigger_country, event_type, severity, affected_minerals } = await request.json()

    const cascade = await getCascadeService().analyzeGeopoliticalCascade(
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
