import { type NextRequest, NextResponse } from "next/server"
import { AdversarialTestingService } from "@/lib/services/adversarial-testing"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const results = await AdversarialTestingService.runAdversarialTests(mineralId)
    return NextResponse.json({ results })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
