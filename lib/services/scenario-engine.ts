import { getDatabase } from "../mongodb"
import type { Scenario, ScenarioAssumption, ScenarioResult, Forecast } from "../types/mineral"
import { ForecastingService } from "./forecasting"
import { RiskEngine } from "./risk-engine"

export class ScenarioEngine {
  private forecastingService = new ForecastingService()
  private riskEngine = new RiskEngine()

  async createScenario(
    name: string,
    description: string,
    createdBy: string,
    mineralId: string,
    baseForecastId: string,
    assumptions: ScenarioAssumption[],
  ): Promise<Scenario> {
    const db = await getDatabase()

    const baseForecast = await db.collection<Forecast>("forecasts").findOne({ _id: baseForecastId })
    if (!baseForecast) {
      throw new Error("Base forecast not found")
    }

    const results = await this.runScenario(baseForecast, assumptions, mineralId)

    const scenario: Scenario = {
      name,
      description,
      created_by: createdBy,
      mineral_id: mineralId,
      base_forecast_id: baseForecastId,
      assumptions,
      results,
      created_at: new Date(),
      updated_at: new Date(),
    }

    await db.collection<Scenario>("scenarios").insertOne(scenario)

    return scenario
  }

  private async runScenario(
    baseForecast: Forecast,
    assumptions: ScenarioAssumption[],
    mineralId: string,
  ): Promise<ScenarioResult> {
    let adjustedVolume = baseForecast.predicted_import_volume
    let adjustedValue = baseForecast.predicted_import_value
    let riskDelta = 0
    let dependencyDelta = 0
    const recommendations: string[] = []

    for (const assumption of assumptions) {
      switch (assumption.type) {
        case "supply_shock":
          const shockImpact = 1 - assumption.value / 100
          adjustedVolume *= shockImpact
          adjustedValue *= shockImpact
          riskDelta += assumption.value * 0.5
          recommendations.push(`Diversify suppliers away from ${assumption.target_country || "affected region"}`)
          recommendations.push("Increase domestic stockpiles")
          break

        case "demand_growth":
          adjustedVolume *= 1 + assumption.value / 100
          adjustedValue *= 1 + assumption.value / 100
          dependencyDelta += assumption.value * 0.3
          recommendations.push("Explore domestic production opportunities")
          recommendations.push("Negotiate long-term supply contracts")
          break

        case "policy_intervention":
          if (assumption.parameter === "domestic_production") {
            adjustedVolume *= 1 - assumption.value / 100
            dependencyDelta -= assumption.value * 0.8
            recommendations.push("Support domestic mining initiatives")
          } else if (assumption.parameter === "import_tariff") {
            adjustedValue *= 1 + assumption.value / 100
            recommendations.push("Assess impact on downstream industries")
          }
          break

        case "price_change":
          adjustedValue *= 1 + assumption.value / 100
          if (assumption.value > 20) {
            recommendations.push("Consider strategic reserves")
            recommendations.push("Explore alternative materials")
          }
          break
      }
    }

    return {
      adjusted_import_volume: adjustedVolume,
      adjusted_import_value: adjustedValue,
      risk_delta: riskDelta,
      dependency_delta: dependencyDelta,
      policy_recommendations: Array.from(new Set(recommendations)),
    }
  }

  async getScenario(id: string): Promise<Scenario | null> {
    const db = await getDatabase()
    const scenario = await db.collection<Scenario>("scenarios").findOne({ _id: id })
    return scenario
  }

  async getAllScenarios(mineralId?: string): Promise<Scenario[]> {
    const db = await getDatabase()
    const query = mineralId ? { mineral_id: mineralId } : {}
    const scenarios = await db.collection<Scenario>("scenarios").find(query).sort({ created_at: -1 }).toArray()
    return scenarios
  }

  async compareScenarios(scenarioIds: string[]): Promise<{
    scenarios: Scenario[]
    comparison: {
      volume_range: [number, number]
      value_range: [number, number]
      avg_risk_delta: number
    }
  }> {
    const db = await getDatabase()
    const scenarios = await db
      .collection<Scenario>("scenarios")
      .find({ _id: { $in: scenarioIds } })
      .toArray()

    const volumes = scenarios.map((s) => s.results.adjusted_import_volume)
    const values = scenarios.map((s) => s.results.adjusted_import_value)
    const risks = scenarios.map((s) => s.results.risk_delta)

    return {
      scenarios,
      comparison: {
        volume_range: [Math.min(...volumes), Math.max(...volumes)],
        value_range: [Math.min(...values), Math.max(...values)],
        avg_risk_delta: risks.reduce((sum, r) => sum + r, 0) / risks.length,
      },
    }
  }
}
