import { NextResponse } from "next/server"
import { ForecastingService } from "@/lib/services/forecasting"

const forecastService = new ForecastingService()

export async function GET(request: Request, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = Number.parseInt(searchParams.get("limit") || "10")

    const { mineralId } = await params
    const forecasts = await forecastService.getForecastHistory(mineralId, limit)

    return NextResponse.json({ forecasts })
  } catch (error) {
    console.error("[v0] Error fetching forecasts:", error)
    return NextResponse.json({ error: "Failed to fetch forecasts" }, { status: 500 })
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ mineralId: string }> }) {
  try {
    const { targetDate, modelType } = await request.json()

    const { mineralId } = await params
    const forecast = await forecastService.generateForecast(mineralId, new Date(targetDate), modelType || "arima")

    return NextResponse.json({ forecast }, { status: 201 })
  } catch (error) {
    console.error("[v0] Error generating forecast:", error)
    return NextResponse.json({ error: "Failed to generate forecast" }, { status: 500 })
  }
}
