import { type NextRequest, NextResponse } from "next/server"
import { AuditLoggerService } from "@/lib/services/audit-logger"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const userId = searchParams.get("userId")
    const action = searchParams.get("action")
    const resourceType = searchParams.get("resourceType")
    const limit = searchParams.get("limit")

    const service = new AuditLoggerService()
    const logs = await service.getAuditLogs(
      {
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        userId: userId || undefined,
        action: action || undefined,
        resourceType: resourceType || undefined,
      },
      limit ? Number.parseInt(limit) : 100,
    )

    return NextResponse.json({ logs, count: logs.length })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
