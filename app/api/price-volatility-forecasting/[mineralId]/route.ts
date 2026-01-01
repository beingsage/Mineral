import { PriceVolatilityForecastingService } from "@/lib/services/price-volatility-forecasting"
import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const body = await request.json()
    const service = new PriceVolatilityForecastingService()
    const { forecastPeriods = 12 } = body

    const { mineralId } = await params
    const forecast = await service.forecastVolatility(mineralId, forecastPeriods)

    return NextResponse.json({ forecast })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
