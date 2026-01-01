import { NextResponse } from "next/server"
import { EXIMAnalysisService } from "@/lib/services/exim-analysis"

// Lazy initialization to avoid MongoDB connection during build
let eximService: EXIMAnalysisService | null = null

function getEXIMService(): EXIMAnalysisService {
  if (!eximService) {
    eximService = new EXIMAnalysisService()
  }
  return eximService
}

export async function POST(request: Request) {
  try {
    const { startDate, endDate } = await request.json()

    if (!startDate || !endDate) {
      return NextResponse.json({ error: "startDate and endDate are required" }, { status: 400 })
    }

    const analysis = await getEXIMService().analyzeEXIMData(new Date(startDate), new Date(endDate))

    return NextResponse.json({ analysis }, { status: 201 })
  } catch (error) {
    console.error("[EXIM Analysis] Error:", error)
    return NextResponse.json({ error: "Failed to analyze EXIM data" }, { status: 500 })
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const mineralId = searchParams.get("mineralId")
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")

    // Default to last 3 years if no dates provided
    const end = endDate ? new Date(endDate) : new Date()
    const start = startDate ? new Date(startDate) : new Date(end.getFullYear() - 3, end.getMonth(), end.getDate())

    // For single mineral analysis, we would filter the data
    // For now, return a summary of available analysis types
    return NextResponse.json({
      available_analyses: [
        {
          type: "full_exim_analysis",
          description: "Complete EXIM analysis for all critical minerals",
          endpoints: {
            post: "/api/exim-analysis",
          },
          parameters: {
            startDate: "ISO date string (required)",
            endDate: "ISO date string (required)",
          },
        },
        {
          type: "trade_patterns",
          description: "Import/export patterns and trends",
          data_includes: ["import_trend", "export_trend", "seasonality_index", "peak_months"],
        },
        {
          type: "trading_partners",
          description: "Key trading partners analysis",
          data_includes: ["partner_share", "yoy_growth", "mineral_breakdown"],
        },
        {
          type: "dependency_ratios",
          description: "Import dependency and supplier concentration",
          data_includes: ["hhi_index", "risk_level", "top_suppliers"],
        },
        {
          type: "trade_balance",
          description: "Trade balance trends and economic implications",
          data_includes: ["balance_history", "deficit_years", "trend_direction"],
        },
        {
          type: "anova_comparisons",
          description: "Statistical comparison across categories, periods, and partners",
          data_includes: ["f_statistic", "p_value", "significant_groups"],
        },
      ],
      india_critical_minerals_count: 30,
      data_source: "DGCI&S (Directorate General of Commercial Intelligence and Statistics)",
    })
  } catch (error) {
    console.error("[EXIM Analysis] Error:", error)
    return NextResponse.json({ error: "Failed to get EXIM analysis info" }, { status: 500 })
  }
}

