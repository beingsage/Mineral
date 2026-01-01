import { MultiModalReportingService } from "@/lib/services/multi-modal-reporting"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const body = await request.json()
    const { format = "json" } = body

    const { mineralId } = await params

    if (format === "pdf") {
      // generate and export as PDF
      const report = await MultiModalReportingService.generatePolicyReport(mineralId, "executive_dashboard", "analyst")
      const pdf = await MultiModalReportingService.exportReportAsPDF(report.id)
      return new NextResponse(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf" } })
    }

    const report = await MultiModalReportingService.generatePolicyReport(mineralId, "executive_dashboard", "analyst")
    return NextResponse.json({ report })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
