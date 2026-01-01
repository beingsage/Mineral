import { GeopoliticalSignalService } from "@/lib/services/geopolitical-signals"
import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const service = new GeopoliticalSignalService()
    const { mineralId } = await params
    const signals = await service.assessGeopoliticalRisk(mineralId)

    return NextResponse.json({ signals })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
