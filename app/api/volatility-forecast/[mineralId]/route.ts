import { type NextRequest, NextResponse } from "next/server"
import { PriceVolatilityForecastingService } from "@/lib/services/price-volatility-forecasting"

export async function POST(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { forecastPeriods } = await request.json()
    const { mineralId } = await params

    const forecast = await PriceVolatilityForecastingService.forecastVolatility(mineralId, forecastPeriods)
    return NextResponse.json({ forecast })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { mineralId } = await params
    const history = await PriceVolatilityForecastingService.getVolatilityHistory(mineralId)
    return NextResponse.json({ history })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
