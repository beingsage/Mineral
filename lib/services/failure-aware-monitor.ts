import { getDatabase } from "../mongodb"
import { AlertService } from "./alert-service"

export interface SystemHealthCheck {
  component: string
  status: "healthy" | "degraded" | "failed"
  last_check: Date
  error_message?: string
  metrics?: Record<string, number>
}

export interface FailureScenario {
  scenario_id: string
  name: string
  description: string
  probability: "low" | "medium" | "high"
  impact: "low" | "medium" | "critical"
  mitigation_steps: string[]
  detected_at?: Date
}

export class FailureAwareMonitor {
  private alertService = new AlertService()

  async checkSystemHealth(): Promise<SystemHealthCheck[]> {
    const checks: SystemHealthCheck[] = []

    // Check data freshness
    checks.push(await this.checkDataFreshness())

    // Check data sources
    checks.push(await this.checkDataSources())

    // Check model validity
    checks.push(await this.checkModelValidity())

    // Check HS code mapping coverage
    checks.push(await this.checkHSCodeCoverage())

    // Store health checks
    const db = await getDatabase()
    await db.collection<SystemHealthCheck>("system_health").insertMany(checks)

    // Generate alerts for failures
    for (const check of checks) {
      if (check.status === "failed") {
        await this.alertService.createAlert({
          mineral_id: "SYSTEM",
          alert_type: "system_failure",
          severity: "critical",
          message: `System component failed: ${check.component}`,
          details: { error: check.error_message },
          triggered_at: new Date(),
        })
      }
    }

    return checks
  }

  private async checkDataFreshness(): Promise<SystemHealthCheck> {
    try {
      const db = await getDatabase()
      const latestRecord = await db.collection("trade_data").findOne({}, { sort: { date: -1 } })

      if (!latestRecord) {
        return {
          component: "data_freshness",
          status: "failed",
          last_check: new Date(),
          error_message: "No trade data found",
        }
      }

      const daysSinceUpdate = (Date.now() - new Date(latestRecord.date).getTime()) / (1000 * 60 * 60 * 24)

      if (daysSinceUpdate > 90) {
        return {
          component: "data_freshness",
          status: "degraded",
          last_check: new Date(),
          error_message: `Data is ${Math.floor(daysSinceUpdate)} days old`,
          metrics: { days_since_update: daysSinceUpdate },
        }
      }

      return {
        component: "data_freshness",
        status: "healthy",
        last_check: new Date(),
        metrics: { days_since_update: daysSinceUpdate },
      }
    } catch (error) {
      return {
        component: "data_freshness",
        status: "failed",
        last_check: new Date(),
        error_message: error instanceof Error ? error.message : "Unknown error",
      }
    }
  }

  private async checkDataSources(): Promise<SystemHealthCheck> {
    try {
      const db = await getDatabase()
      const sources = await db
        .collection("raw_ingestion_logs")
        .aggregate([
          {
            $group: {
              _id: "$source",
              last_ingestion: { $max: "$ingested_at" },
              total_batches: { $sum: 1 },
            },
          },
        ])
        .toArray()

      const expectedSources = ["dgcis", "ibm", "tradestat"]
      const missingSources = expectedSources.filter((s) => !sources.find((src) => src._id === s))

      if (missingSources.length > 0) {
        return {
          component: "data_sources",
          status: "degraded",
          last_check: new Date(),
          error_message: `Missing sources: ${missingSources.join(", ")}`,
          metrics: { active_sources: sources.length, expected_sources: expectedSources.length },
        }
      }

      return {
        component: "data_sources",
        status: "healthy",
        last_check: new Date(),
        metrics: { active_sources: sources.length },
      }
    } catch (error) {
      return {
        component: "data_sources",
        status: "failed",
        last_check: new Date(),
        error_message: error instanceof Error ? error.message : "Unknown error",
      }
    }
  }

  private async checkModelValidity(): Promise<SystemHealthCheck> {
    try {
      const db = await getDatabase()
      const models = await db.collection("model_registry").find().toArray()

      const now = new Date()
      const expiredModels = models.filter((m) => {
        if (!m.valid_until) return false
        return new Date(m.valid_until) < now
      })

      if (expiredModels.length > 0) {
        return {
          component: "model_validity",
          status: "degraded",
          last_check: new Date(),
          error_message: `${expiredModels.length} models expired`,
          metrics: { expired_models: expiredModels.length, total_models: models.length },
        }
      }

      return {
        component: "model_validity",
        status: "healthy",
        last_check: new Date(),
        metrics: { total_models: models.length },
      }
    } catch (error) {
      return {
        component: "model_validity",
        status: "failed",
        last_check: new Date(),
        error_message: error instanceof Error ? error.message : "Unknown error",
      }
    }
  }

  private async checkHSCodeCoverage(): Promise<SystemHealthCheck> {
    try {
      const db = await getDatabase()

      const unmappedCodes = await db
        .collection("trade_data")
        .aggregate([
          {
            $lookup: {
              from: "minerals",
              let: { hs_code: "$hs_code" },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $in: ["$$hs_code", "$hs_codes.code"],
                    },
                  },
                },
              ],
              as: "mineral",
            },
          },
          {
            $match: {
              mineral: { $size: 0 },
            },
          },
          {
            $group: {
              _id: "$hs_code",
              count: { $sum: 1 },
            },
          },
        ])
        .toArray()

      if (unmappedCodes.length > 10) {
        return {
          component: "hs_code_coverage",
          status: "degraded",
          last_check: new Date(),
          error_message: `${unmappedCodes.length} HS codes not mapped`,
          metrics: { unmapped_codes: unmappedCodes.length },
        }
      }

      return {
        component: "hs_code_coverage",
        status: "healthy",
        last_check: new Date(),
        metrics: { unmapped_codes: unmappedCodes.length },
      }
    } catch (error) {
      return {
        component: "hs_code_coverage",
        status: "failed",
        last_check: new Date(),
        error_message: error instanceof Error ? error.message : "Unknown error",
      }
    }
  }

  async defineFailureScenarios(): Promise<FailureScenario[]> {
    const scenarios: FailureScenario[] = [
      {
        scenario_id: "source_停止_dgcis",
        name: "DGCIS stops publishing",
        description: "Primary data source becomes unavailable",
        probability: "low",
        impact: "critical",
        mitigation_steps: [
          "Switch to IBM as primary source",
          "Request emergency data from ministry",
          "Use forecast models for short-term projections",
        ],
      },
      {
        scenario_id: "hs_code_change",
        name: "HS code classification changes",
        description: "ITC updates HS code structure unexpectedly",
        probability: "medium",
        impact: "high",
        mitigation_steps: [
          "Activate HS code mapping review workflow",
          "Freeze forecasts until remapping complete",
          "Alert users of potential data discontinuity",
        ],
      },
      {
        scenario_id: "geopolitical_shock",
        name: "Geopolitical supply shock",
        description: "Major supplier suddenly restricts exports",
        probability: "medium",
        impact: "critical",
        mitigation_steps: [
          "Run emergency scenario simulations",
          "Activate alternative supplier analysis",
          "Generate policy briefs for decision-makers",
        ],
      },
      {
        scenario_id: "model_drift",
        name: "Forecast model drift detected",
        description: "Model accuracy degrades below threshold",
        probability: "high",
        impact: "medium",
        mitigation_steps: [
          "Trigger model retraining pipeline",
          "Switch to fallback models",
          "Flag forecasts with lower confidence",
        ],
      },
    ]

    const db = await getDatabase()
    await db.collection<FailureScenario>("failure_scenarios").insertMany(scenarios)

    return scenarios
  }

  async detectFailureScenario(scenarioId: string): Promise<void> {
    const db = await getDatabase()

    await db.collection<FailureScenario>("failure_scenarios").updateOne(
      { scenario_id: scenarioId },
      {
        $set: { detected_at: new Date() },
      },
    )

    const scenario = await db.collection<FailureScenario>("failure_scenarios").findOne({ scenario_id: scenarioId })

    if (scenario) {
      await this.alertService.createAlert({
        mineral_id: "SYSTEM",
        alert_type: "failure_scenario",
        severity: scenario.impact === "critical" ? "critical" : "high",
        message: `Failure scenario detected: ${scenario.name}`,
        details: {
          description: scenario.description,
          mitigation_steps: scenario.mitigation_steps,
        },
        triggered_at: new Date(),
      })
    }
  }
}
