import { type NextRequest, NextResponse } from "next/server"
import { AlternativeSourcingService } from "@/lib/services/alternative-sourcing"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { currentSuppliers } = await request.json()
    const { mineralId } = await params
    const strategy = await AlternativeSourcingService.analyzeAlternativeSources(mineralId, currentSuppliers)
    return NextResponse.json({ strategy })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const history = await AlternativeSourcingService.getStrategyHistory(mineralId)
    return NextResponse.json({ history })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
