import { type NextRequest, NextResponse } from "next/server"
import { MultiModalReportingService } from "@/lib/services/multi-modal-reporting"

export async function GET(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const reports = await MultiModalReportingService.getReportHistory(mineralId)
    return NextResponse.json({ reports })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
