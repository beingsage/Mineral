import { type NextRequest, NextResponse } from "next/server"
import { TemporalVersioningService } from "@/lib/services/temporal-versioning"

const temporalService = new TemporalVersioningService()

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const entityType = searchParams.get("entity_type")
    const entityId = searchParams.get("entity_id")

    if (!entityType || !entityId) {
      return NextResponse.json({ error: "Missing entity_type or entity_id" }, { status: 400 })
    }

    const history = await temporalService.getVersionHistory(entityType, entityId)

    return NextResponse.json(history)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
