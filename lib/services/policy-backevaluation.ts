import { getDatabase } from "../mongodb"
import type { Scenario, TradeData } from "../types/mineral"

// Feature 10: Policy Impact Back-Evaluation Loop
export interface PolicyBackEvaluation {
  scenario_id: string
  policy_name: string
  simulation_date: Date
  evaluation_date: Date
  simulated_outcomes: {
    import_volume: number
    import_value: number
    risk_delta: number
    dependency_delta: number
  }
  actual_outcomes: {
    import_volume: number
    import_value: number
    risk_delta: number
    dependency_delta: number
  }
  deviations: {
    volume_error_pct: number
    value_error_pct: number
    risk_error: number
    dependency_error: number
  }
  accuracy_score: number
  lessons_learned: string[]
  model_adjustments_needed: string[]
  created_at: Date
}

export class PolicyBackEvaluationService {
  /**
   * Backtest a policy configuration for a mineral.
   * Basic implementation: if `policyConfig.scenario_id` is provided, evaluate that scenario;
   * otherwise return a light-weight summary using `evaluateAllScenarios` for the mineral.
   */
  async backtestPolicy(mineralId: string, policyConfig: any) {
    if (policyConfig?.scenario_id) {
      return this.evaluateScenario(policyConfig.scenario_id)
    }

    const results = await this.evaluateAllScenarios()
    return {
      message: "Backtest summary",
      mineralId,
      summary: results.summary,
      sample_evaluations: results.evaluations.slice(0, 3),
    }
  }
  async evaluateScenario(scenarioId: string): Promise<PolicyBackEvaluation> {
    const db = await getDatabase()

    const scenario = await db.collection<Scenario>("scenarios").findOne({ _id: scenarioId })
    if (!scenario) throw new Error("Scenario not found")

    // Get simulated outcomes
    const simulated = scenario.results

    // Get actual outcomes for the same period
    const actual = await this.getActualOutcomes(scenario.mineral_id, scenario.created_at, new Date())

    // Calculate deviations
    const volumeErrorPct =
      ((actual.import_volume - simulated.adjusted_import_volume) / simulated.adjusted_import_volume) * 100
    const valueErrorPct =
      ((actual.import_value - simulated.adjusted_import_value) / simulated.adjusted_import_value) * 100
    const riskError = actual.risk_delta - simulated.risk_delta
    const dependencyError = actual.dependency_delta - simulated.dependency_delta

    // Calculate accuracy score (inverse of average absolute error)
    const avgErrorPct = (Math.abs(volumeErrorPct) + Math.abs(valueErrorPct)) / 2
    const accuracyScore = Math.max(0, 100 - avgErrorPct)

    // Generate lessons learned
    const lessons = this.generateLessonsLearned(scenario, { volumeErrorPct, valueErrorPct, riskError, dependencyError })

    // Suggest model adjustments
    const adjustments = this.suggestModelAdjustments({ volumeErrorPct, valueErrorPct, riskError, dependencyError })

    const evaluation: PolicyBackEvaluation = {
      scenario_id: scenarioId,
      policy_name: scenario.name,
      simulation_date: scenario.created_at,
      evaluation_date: new Date(),
      simulated_outcomes: {
        import_volume: simulated.adjusted_import_volume,
        import_value: simulated.adjusted_import_value,
        risk_delta: simulated.risk_delta,
        dependency_delta: simulated.dependency_delta,
      },
      actual_outcomes: actual,
      deviations: {
        volume_error_pct: volumeErrorPct,
        value_error_pct: valueErrorPct,
        risk_error: riskError,
        dependency_error: dependencyError,
      },
      accuracy_score: accuracyScore,
      lessons_learned: lessons,
      model_adjustments_needed: adjustments,
      created_at: new Date(),
    }

    await db.collection<PolicyBackEvaluation>("policy_backevaluations").insertOne(evaluation)

    return evaluation
  }

  private async getActualOutcomes(
    mineralId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<PolicyBackEvaluation["actual_outcomes"]> {
    const db = await getDatabase()

    // Get actual trade data
    const tradeResult = await db
      .collection<TradeData>("trade_data")
      .aggregate([
        {
          $match: {
            mineral_id: mineralId,
            trade_type: "import",
            date: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: null,
            total_volume: { $sum: "$quantity" },
            total_value: { $sum: "$value_usd" },
          },
        },
      ])
      .toArray()

    // Get actual risk metrics
    const riskBefore = await db
      .collection("supply_risks")
      .findOne({ mineral_id: mineralId, date: { $lte: startDate } }, { sort: { date: -1 } })

    const riskAfter = await db
      .collection("supply_risks")
      .findOne({ mineral_id: mineralId, date: { $gte: endDate } }, { sort: { date: 1 } })

    const riskDelta =
      riskAfter && riskBefore ? (riskAfter.supply_shock_sensitivity - riskBefore.supply_shock_sensitivity) * 100 : 0

    const dependencyDelta =
      riskAfter && riskBefore ? riskAfter.import_dependency_ratio - riskBefore.import_dependency_ratio : 0

    return {
      import_volume: tradeResult[0]?.total_volume || 0,
      import_value: tradeResult[0]?.total_value || 0,
      risk_delta: riskDelta,
      dependency_delta: dependencyDelta,
    }
  }

  private generateLessonsLearned(
    scenario: Scenario,
    errors: {
      volumeErrorPct: number
      valueErrorPct: number
      riskError: number
      dependencyError: number
    },
  ): string[] {
    const lessons: string[] = []

    if (Math.abs(errors.volumeErrorPct) > 20) {
      lessons.push(
        `Volume forecasts were ${errors.volumeErrorPct > 0 ? "too conservative" : "too optimistic"} by ${Math.abs(errors.volumeErrorPct).toFixed(1)}%. ` +
          `Consider adjusting demand elasticity assumptions.`,
      )
    }

    if (Math.abs(errors.valueErrorPct) > 20) {
      lessons.push(
        `Price projections ${errors.valueErrorPct > 0 ? "underestimated" : "overestimated"} market response. ` +
          `Review price elasticity parameters.`,
      )
    }

    if (Math.abs(errors.riskError) > 10) {
      lessons.push(
        `Risk impact was ${errors.riskError > 0 ? "underestimated" : "overestimated"}. ` +
          `Scenario assumptions about ${scenario.assumptions[0]?.type || "market conditions"} need refinement.`,
      )
    }

    // Scenario-specific lessons
    for (const assumption of scenario.assumptions) {
      if (assumption.type === "supply_shock" && Math.abs(errors.volumeErrorPct) > 15) {
        lessons.push(
          `Supply shock recovery was ${errors.volumeErrorPct > 0 ? "faster" : "slower"} than modeled. ` +
            `Review supplier elasticity data for ${assumption.target_country || "affected regions"}.`,
        )
      }
    }

    if (lessons.length === 0) {
      lessons.push("Scenario predictions were accurate. Current modeling approach is appropriate.")
    }

    return lessons
  }

  private suggestModelAdjustments(errors: {
    volumeErrorPct: number
    valueErrorPct: number
    riskError: number
    dependencyError: number
  }): string[] {
    const adjustments: string[] = []

    if (Math.abs(errors.volumeErrorPct) > 25) {
      adjustments.push("Recalibrate demand forecasting model with recent data")
      adjustments.push("Review and update demand elasticity coefficients")
    }

    if (Math.abs(errors.valueErrorPct) > 25) {
      adjustments.push("Update price response functions")
      adjustments.push("Incorporate more recent commodity price correlations")
    }

    if (Math.abs(errors.riskError) > 15) {
      adjustments.push("Refine risk propagation algorithm")
      adjustments.push("Update geopolitical risk weights")
    }

    if (Math.abs(errors.dependencyError) > 10) {
      adjustments.push("Revise dependency calculation methodology")
      adjustments.push("Update supplier diversification parameters")
    }

    // Overall model health
    const avgError = (Math.abs(errors.volumeErrorPct) + Math.abs(errors.valueErrorPct)) / 2
    if (avgError > 30) {
      adjustments.push("Consider regime-aware forecasting due to structural market changes")
      adjustments.push("Evaluate if model requires complete retraining")
    }

    return adjustments
  }

  async evaluateAllScenarios(lookbackMonths = 6): Promise<{
    evaluations: PolicyBackEvaluation[]
    summary: {
      total_evaluated: number
      avg_accuracy: number
      best_performing: string
      worst_performing: string
      common_adjustments: string[]
    }
  }> {
    const db = await getDatabase()

    const cutoffDate = new Date()
    cutoffDate.setMonth(cutoffDate.getMonth() - lookbackMonths)

    const scenarios = await db
      .collection<Scenario>("scenarios")
      .find({
        created_at: { $lte: cutoffDate },
      })
      .toArray()

    const evaluations: PolicyBackEvaluation[] = []
    const allAdjustments: string[] = []
    let totalAccuracy = 0
    let bestScore = 0
    let worstScore = 100
    let bestName = ""
    let worstName = ""

    for (const scenario of scenarios) {
      try {
        const evaluation = await this.evaluateScenario(scenario._id.toString())
        evaluations.push(evaluation)

        totalAccuracy += evaluation.accuracy_score
        allAdjustments.push(...evaluation.model_adjustments_needed)

        if (evaluation.accuracy_score > bestScore) {
          bestScore = evaluation.accuracy_score
          bestName = scenario.name
        }
        if (evaluation.accuracy_score < worstScore) {
          worstScore = evaluation.accuracy_score
          worstName = scenario.name
        }
      } catch (error) {
        console.error(`[v0] Failed to evaluate scenario ${scenario.name}:`, error)
      }
    }

    // Find most common adjustments
    const adjustmentCounts = new Map<string, number>()
    for (const adj of allAdjustments) {
      adjustmentCounts.set(adj, (adjustmentCounts.get(adj) || 0) + 1)
    }

    const commonAdjustments = Array.from(adjustmentCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([adj]) => adj)

    return {
      evaluations,
      summary: {
        total_evaluated: evaluations.length,
        avg_accuracy: evaluations.length > 0 ? totalAccuracy / evaluations.length : 0,
        best_performing: bestName,
        worst_performing: worstName,
        common_adjustments: commonAdjustments,
      },
    }
  }
}
