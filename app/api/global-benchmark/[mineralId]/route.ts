import { type NextRequest, NextResponse } from "next/server"
import { GlobalBenchmarkingService } from "@/lib/services/global-benchmarking"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const benchmark = await GlobalBenchmarkingService.benchmarkAgainstGlobal(mineralId)
    return NextResponse.json({ benchmark })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
