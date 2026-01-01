import { type NextRequest, NextResponse } from "next/server"
import { PipelineOrchestrator } from "@/lib/services/pipeline-orchestrator"

const orchestrator = new PipelineOrchestrator()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { pipeline, ...params } = body

    let result

    switch (pipeline) {
      case "semantic_resolution":
        result = await orchestrator.runSemanticResolutionPipeline(new Date(params.startDate), new Date(params.endDate))
        break
      case "normalization":
        result = await orchestrator.runNormalizationPipeline(params.mineralId)
        break
      case "feature_engineering":
        result = await orchestrator.runFeatureEngineeringPipeline(params.mineralId)
        break
      case "analytics":
        result = await orchestrator.runAnalyticsPipeline(params.mineralId)
        break
      case "forecasting":
        result = await orchestrator.runForecastingPipeline(params.mineralId, params.horizonMonths)
        break
      case "scenario":
        result = await orchestrator.runScenarioPipeline(params)
        break
      default:
        return NextResponse.json({ error: "Unknown pipeline" }, { status: 400 })
    }

    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unknown error" }, { status: 500 })
  }
}
