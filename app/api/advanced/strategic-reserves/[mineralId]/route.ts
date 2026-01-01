import { NextResponse } from "next/server"
import { StrategicReserveOptimizationService } from "@/lib/services/strategic-reserve-optimization"

// Lazy initialization to avoid MongoDB connection during build
let reserveService: StrategicReserveOptimizationService | null = null

function getReserveService(): StrategicReserveOptimizationService {
  if (!reserveService) {
    reserveService = new StrategicReserveOptimizationService()
  }
  return reserveService
}

export async function GET(request: Request, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const optimization = await getReserveService().optimizeReserveStrategy(mineralId)

    return NextResponse.json({ optimization })
  } catch (error) {
    console.error("[v0] Error optimizing reserves:", error)
    return NextResponse.json({ error: "Failed to optimize reserve strategy" }, { status: 500 })
  }
}
