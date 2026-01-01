import { NextResponse } from "next/server"
import { SupplyChainResilienceService } from "@/lib/services/supply-chain-resilience"

const resilienceService = new SupplyChainResilienceService()

export async function GET(request: Request, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const resilience = await resilienceService.assessSupplyChainResilience(mineralId)

    return NextResponse.json({ resilience })
  } catch (error) {
    console.error("[v0] Error assessing resilience:", error)
    return NextResponse.json({ error: "Failed to assess supply chain resilience" }, { status: 500 })
  }
}
