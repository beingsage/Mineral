import { type NextRequest, NextResponse } from "next/server"
import { DownstreamDemandService } from "@/lib/services/downstream-demand"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const analysis = await DownstreamDemandService.analyzeDownstreamDemand(mineralId)
    return NextResponse.json({ analysis })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
