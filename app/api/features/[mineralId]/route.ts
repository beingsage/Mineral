import { type NextRequest, NextResponse } from "next/server"
import { FeatureStoreService } from "@/lib/services/feature-store"

export async function GET(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const version = searchParams.get("version")
    const limit = searchParams.get("limit")

    const service = new FeatureStoreService()

    let features
    const { mineralId } = await params
    if (startDate && endDate) {
      features = await service.getFeatures(mineralId, new Date(startDate), new Date(endDate), version || undefined)
    } else {
      features = await service.getLatestFeatures(mineralId, limit ? Number.parseInt(limit) : 12)
    }

    return NextResponse.json({ features })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const body = await request.json()
    const { startDate, endDate } = body

    const service = new FeatureStoreService()
    const { mineralId } = await params
    const features = await service.generateFeatures(mineralId, new Date(startDate), new Date(endDate))

    return NextResponse.json({ features, count: features.length })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
