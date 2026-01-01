import { type NextRequest, NextResponse } from "next/server"
import { DomesticCapacityService } from "@/lib/services/domestic-capacity"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const assessment = await DomesticCapacityService.assessDomesticCapacity(mineralId)
    return NextResponse.json({ assessment })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
