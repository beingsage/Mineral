import { NextResponse } from "next/server"
import { SupplyChainResilienceService } from "@/lib/services/supply-chain-resilience"

// Lazy initialization to avoid MongoDB connection during build
let resilienceService: SupplyChainResilienceService | null = null

function getResilienceService(): SupplyChainResilienceService {
  if (!resilienceService) {
    resilienceService = new SupplyChainResilienceService()
  }
  return resilienceService
}

export async function GET(request: Request, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const resilience = await getResilienceService().assessSupplyChainResilience(mineralId)

    return NextResponse.json({ resilience })
  } catch (error) {
    console.error("[v0] Error assessing resilience:", error)
    return NextResponse.json({ error: "Failed to assess supply chain resilience" }, { status: 500 })
  }
}
