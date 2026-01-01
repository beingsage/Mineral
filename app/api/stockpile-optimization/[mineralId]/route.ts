import { type NextRequest, NextResponse } from "next/server"
import { StockpileOptimizationService } from "@/lib/services/stockpile-optimization"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { annualDemand, targetCoverage } = await request.json()
    const { mineralId } = await params
    const optimization = await StockpileOptimizationService.optimizeStockpile(mineralId, annualDemand, targetCoverage)
    return NextResponse.json({ optimization })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
