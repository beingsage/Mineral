import { type NextRequest, NextResponse } from "next/server"
import { MineralDependencyGraphService } from "@/lib/services/mineral-dependency-graph"

export async function GET(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const graph = await MineralDependencyGraphService.buildDependencyGraph(mineralId)
    return NextResponse.json({ graph })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { depth } = await request.json()
    const { mineralId } = await params
    const graph = await MineralDependencyGraphService.buildDependencyGraph(mineralId, depth || 3)
    return NextResponse.json({ graph })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
