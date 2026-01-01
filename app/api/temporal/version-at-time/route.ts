import { type NextRequest, NextResponse } from "next/server"
import { TemporalVersioningService } from "@/lib/services/temporal-versioning"

const temporalService = new TemporalVersioningService()

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const entityType = searchParams.get("entity_type")
    const entityId = searchParams.get("entity_id")
    const timestamp = searchParams.get("timestamp")

    if (!entityType || !entityId || !timestamp) {
      return NextResponse.json({ error: "Missing entity_type, entity_id, or timestamp" }, { status: 400 })
    }

    const version = await temporalService.getVersionAtTime(entityType, entityId, new Date(timestamp))

    return NextResponse.json(version)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
