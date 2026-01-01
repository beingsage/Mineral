import { type NextRequest, NextResponse } from "next/server"
import { AlertService } from "@/lib/services/alert-service"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const service = new AlertService()
    await service.acknowledgeAlert(id)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
