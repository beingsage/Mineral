import { type NextRequest, NextResponse } from "next/server"
import { PipelineOrchestrator } from "@/lib/services/pipeline-orchestrator"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const orchestrator = new PipelineOrchestrator()
    const { mineralId } = await params
    const results = await orchestrator.runMasterPipeline(mineralId)
    return NextResponse.json({ results })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
