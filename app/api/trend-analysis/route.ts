import { NextResponse } from "next/server"
import { TrendAnalysisService } from "@/lib/services/trend-analysis"

// Lazy initialization to avoid MongoDB connection during build
let trendService: TrendAnalysisService | null = null

function getTrendService(): TrendAnalysisService {
  if (!trendService) {
    trendService = new TrendAnalysisService()
  }
  return trendService
}

export async function POST(request: Request) {
  try {
    const { mineralId, startDate, endDate } = await request.json()

    if (!mineralId) {
      return NextResponse.json({ error: "mineralId is required" }, { status: 400 })
    }

    const start = startDate ? new Date(startDate) : new Date(2017, 0, 1) // Default: 2017
    const end = endDate ? new Date(endDate) : new Date() // Default: present

    const analysis = await getTrendService().analyzeTrend(mineralId, start, end)

    return NextResponse.json({ analysis }, { status: 201 })
  } catch (error) {
    console.error("[Trend Analysis] Error:", error)
    return NextResponse.json({ error: "Failed to analyze trends" }, { status: 500 })
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const mineralId = searchParams.get("mineralId")

    if (!mineralId) {
      return NextResponse.json({
        available_features: [
          {
            feature: "temporal_analysis",
            description: "Analyze trade flows over time (2017-present)",
            parameters: ["mineralId", "startDate", "endDate"],
          },
          {
            feature: "seasonal_patterns",
            description: "Identify monthly/quarterly seasonal patterns",
            data_includes: ["seasonal_index", "peak_month", "trend_direction"],
          },
          {
            feature: "cyclical_trends",
            description: "Detect business cycles and recurring patterns",
            data_includes: ["peak_dates", "trough_dates", "cycle_amplitude", "current_phase"],
          },
          {
            feature: "structural_changes",
            description: "Identify regime shifts and policy impacts",
            data_includes: ["change_date", "change_type", "magnitude", "affected_minerals"],
          },
          {
            feature: "price_variations",
            description: "Analyze price trends and volatility",
            data_includes: ["price_per_unit", "price_volatility", "price_range"],
          },
          {
            feature: "global_correlations",
            description: "Correlate with global market conditions",
            data_includes: ["lme_index", "gdp_growth", "dxy", "commodity_index"],
          },
        ],
        default_date_range: {
          start: "2017-01-01",
          end: new Date().toISOString().split("T")[0],
        },
      })
    }

    // Return sample structure if no analysis requested
    return NextResponse.json({
      message: "Use POST to run trend analysis",
      example_request: {
        mineralId: "mineral_id_or_name",
        startDate: "2017-01-01",
        endDate: "2024-12-31",
      },
    })
  } catch (error) {
    console.error("[Trend Analysis] Error:", error)
    return NextResponse.json({ error: "Failed to get trend analysis info" }, { status: 500 })
  }
}

