import { type NextRequest, NextResponse } from "next/server"
import { StateExtractionService } from "@/lib/services/state-extraction"

// Lazy initialization to avoid MongoDB connection during build
let stateExtractionService: StateExtractionService | null = null

function getService(): StateExtractionService {
  if (!stateExtractionService) {
    stateExtractionService = new StateExtractionService()
  }
  return stateExtractionService
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const {
      states,
      minerals,
      startYear = 2020,
      endYear = 2024,
      chapters = ["25", "26", "27"],
      includeProcessing = true,
      includeValueChainFlows = true,
      correlationThreshold = 0.5,
    } = body

    const analysis = await getService().analyzeStateExtraction({
      states,
      minerals,
      startYear,
      endYear,
      chapters,
      includeProcessing,
      includeValueChainFlows,
      correlationThreshold,
    })

    return NextResponse.json({ analysis }, { status: 201 })
  } catch (error) {
    console.error("[StateExtraction] Error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get("action")

    if (action === "summary") {
      // Get quick summary of latest analysis
      const summary = await getService().getAnalysisSummary()
      return NextResponse.json({ summary })
    }

    // Default: return API documentation and available analysis types
    return NextResponse.json({
      description: "State-Level Mineral Extraction Mapping API",
      endpoints: {
        post: "/api/state-extraction",
        get_summary: "/api/state-extraction?action=summary",
      },
      parameters: {
        states: {
          type: "array",
          description: "Array of Indian state codes (e.g., ['OD', 'JH', 'CG'])",
          optional: true,
          default: "All major mineral-producing states",
        },
        minerals: {
          type: "array",
          description: "Array of mineral IDs to analyze",
          optional: true,
          default: "All minerals",
        },
        startYear: {
          type: "number",
          description: "Start year for analysis period",
          optional: true,
          default: 2020,
        },
        endYear: {
          type: "number",
          description: "End year for analysis period",
          optional: true,
          default: 2024,
        },
        chapters: {
          type: "array",
          description: "GST HSN chapters (25: Minerals, 26: Ores, 27: Energy minerals)",
          optional: true,
          default: ["25", "26", "27"],
        },
        includeProcessing: {
          type: "boolean",
          description: "Include processing capacity analysis",
          optional: true,
          default: true,
        },
        includeValueChainFlows: {
          type: "boolean",
          description: "Include inter-state mineral flow analysis",
          optional: true,
          default: true,
        },
        correlationThreshold: {
          type: "number",
          description: "Minimum data quality score for correlation analysis (0-1)",
          optional: true,
          default: 0.5,
        },
      },
      data_sources: [
        "GST Network - Mineral tax collection data",
        "Indian Bureau of Mines (IBM) - Production statistics",
        "Geological Survey of India (GSI) - Resource assessment",
      ],
      analysis_includes: [
        "State-wise production summaries",
        "GST-production correlation analysis",
        "Value chain mapping (extraction → processing → consumption)",
        "Gap identification (data, processing, production)",
        "Strategic recommendations",
      ],
      supported_states: [
        { code: "OD", name: "Odisha", keyMinerals: "Iron Ore, Bauxite, Manganese, Coal" },
        { code: "JH", name: "Jharkhand", keyMinerals: "Iron Ore, Coal, Copper, Mica" },
        { code: "CG", name: "Chhattisgarh", keyMinerals: "Iron Ore, Bauxite, Coal, Limestone" },
        { code: "KA", name: "Karnataka", keyMinerals: "Iron Ore, Manganese, Gold, Chromite" },
        { code: "RJ", name: "Rajasthan", keyMinerals: "Lead, Zinc, Copper, Silver" },
        { code: "MP", name: "Madhya Pradesh", keyMinerals: "Manganese, Bauxite, Coal, Copper" },
        { code: "AP", name: "Andhra Pradesh", keyMinerals: "Bauxite, Manganese, Limestone, Coal" },
        { code: "TS", name: "Telangana", keyMinerals: "Coal, Limestone, Granite" },
        { code: "GJ", name: "Gujarat", keyMinerals: "Limestone, Bauxite, Natural Gas" },
        { code: "MH", name: "Maharashtra", keyMinerals: "Manganese, Limestone, Coal" },
        { code: "WB", name: "West Bengal", keyMinerals: "Coal, Iron Ore, Copper" },
        { code: "TN", name: "Tamil Nadu", keyMinerals: "Limestone, Magnesite, Granite" },
      ],
    })
  } catch (error) {
    console.error("[StateExtraction] Error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}

