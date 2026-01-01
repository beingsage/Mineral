import { type NextRequest, NextResponse } from "next/server"
import { AlertService } from "@/lib/services/alert-service"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = searchParams.get("limit")

    const service = new AlertService()
    const alerts = await service.getActiveAlerts(limit ? Number.parseInt(limit) : 20)

    return NextResponse.json({ alerts, count: alerts.length })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
