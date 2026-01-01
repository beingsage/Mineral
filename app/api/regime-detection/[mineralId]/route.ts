import { type NextRequest, NextResponse } from "next/server"
import { RegimeDetectionService } from "@/lib/services/regime-detection"

export async function GET(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")

    if (!startDate || !endDate) {
      return NextResponse.json({ error: "startDate and endDate required" }, { status: 400 })
    }
    if (!startDate || !endDate) {
      return NextResponse.json({ error: "startDate and endDate required" }, { status: 400 })
    }
    const { mineralId } = await params
    const result = await RegimeDetectionService.detectRegimeShifts(mineralId, new Date(startDate), new Date(endDate))
    return NextResponse.json({ result })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
