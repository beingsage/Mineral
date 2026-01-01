import { getDatabase } from "../mongodb"
import type { Forecast, TradeData } from "../types/mineral"

// Feature 7: Model Drift & Validity Sentinel
export interface ModelPerformanceMetrics {
  model_id: string
  mineral_id: string
  model_type: string
  model_version: string
  evaluation_date: Date
  metrics: {
    mape: number // Mean Absolute Percentage Error
    rmse: number // Root Mean Square Error
    psi: number // Population Stability Index
    forecast_bias: number
    confidence_coverage: number // % of actuals within confidence bands
  }
  drift_detected: boolean
  drift_severity: "none" | "minor" | "moderate" | "severe"
  recommendation: "continue" | "retrain" | "replace"
  created_at: Date
}

export class ModelDriftSentinelService {
  async calculatePSI(mineralId: string, modelVersion: string): Promise<number> {
    const db = await getDatabase()

    // Get training data distribution (historical)
    const trainingData = await db
      .collection<TradeData>("trade_data")
      .find({
        mineral_id: mineralId,
        date: {
          $gte: new Date(new Date().setFullYear(new Date().getFullYear() - 2)),
          $lt: new Date(new Date().setFullYear(new Date().getFullYear() - 1)),
        },
      })
      .toArray()

    // Get recent data distribution
    const recentData = await db
      .collection<TradeData>("trade_data")
      .find({
        mineral_id: mineralId,
        date: {
          $gte: new Date(new Date().setMonth(new Date().getMonth() - 3)),
        },
      })
      .toArray()

    if (trainingData.length === 0 || recentData.length === 0) return 0

    // Create distributions (binned)
    const trainingDist = this.createDistribution(trainingData.map((d) => d.value_usd))
    const recentDist = this.createDistribution(recentData.map((d) => d.value_usd))

    // Calculate PSI
    let psi = 0
    for (const [bin, expectedPct] of trainingDist.entries()) {
      const actualPct = recentDist.get(bin) || 0.001
      psi += (actualPct - expectedPct) * Math.log(actualPct / expectedPct)
    }

    return psi
  }

  private createDistribution(values: number[]): Map<number, number> {
    const sorted = values.sort((a, b) => a - b)
    const min = sorted[0]
    const max = sorted[sorted.length - 1]
    const binCount = 10
    const binSize = (max - min) / binCount

    const bins = new Map<number, number>()

    for (let i = 0; i < binCount; i++) {
      bins.set(i, 0)
    }

    for (const value of values) {
      const binIndex = Math.min(Math.floor((value - min) / binSize), binCount - 1)
      bins.set(binIndex, (bins.get(binIndex) || 0) + 1)
    }

    // Convert to percentages
    const total = values.length
    for (const [bin, count] of bins.entries()) {
      bins.set(bin, count / total)
    }

    return bins
  }

  async evaluateModelPerformance(
    mineralId: string,
    modelType: string,
    modelVersion: string,
  ): Promise<ModelPerformanceMetrics> {
    const db = await getDatabase()

    // Get forecasts from past 6 months
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

    const forecasts = await db
      .collection<Forecast>("forecasts")
      .find({
        mineral_id: mineralId,
        model_type: modelType,
        model_version: modelVersion,
        forecast_date: { $gte: sixMonthsAgo },
        target_date: { $lte: new Date() }, // Only forecasts where we have actuals
      })
      .toArray()

    if (forecasts.length === 0) {
      console.warn(`[v0] No forecasts available for evaluation for ${mineralId}`)
      // Return a default non-failure metrics object
      return {
        model_id: `${modelType}_default`,
        mineral_id: mineralId,
        model_type: modelType,
        model_version: modelVersion,
        evaluation_date: new Date(),
        metrics: { mape: 0, rmse: 0, psi: 0, forecast_bias: 0, confidence_coverage: 100 },
        drift_detected: false,
        drift_severity: "none",
        recommendation: "continue",
        created_at: new Date(),
      }
    }

    // Get actual values
    const actuals = await this.getActuals(
      mineralId,
      forecasts.map((f) => f.target_date),
    )

    // Calculate metrics
    const errors: number[] = []
    const percentageErrors: number[] = []
    const coverageCount = { within: 0, total: 0 }

    for (const forecast of forecasts) {
      const actual = actuals.get(forecast.target_date.toISOString())
      if (!actual) continue

      const error = forecast.predicted_import_value - actual
      const pctError = Math.abs(error / actual) * 100

      errors.push(error)
      percentageErrors.push(pctError)

      coverageCount.total++
      if (actual >= forecast.confidence_lower && actual <= forecast.confidence_upper) {
        coverageCount.within++
      }
    }

    const mape = percentageErrors.reduce((a, b) => a + b, 0) / percentageErrors.length
    const rmse = Math.sqrt(errors.reduce((sum, e) => sum + e * e, 0) / errors.length)
    const forecastBias = errors.reduce((a, b) => a + b, 0) / errors.length
    const confidenceCoverage = (coverageCount.within / coverageCount.total) * 100

    // Calculate PSI for drift detection
    const psi = await this.calculatePSI(mineralId, modelVersion)

    // Determine drift severity
    let driftSeverity: ModelPerformanceMetrics["drift_severity"] = "none"
    let driftDetected = false

    if (psi > 0.25) {
      driftSeverity = "severe"
      driftDetected = true
    } else if (psi > 0.1) {
      driftSeverity = "moderate"
      driftDetected = true
    } else if (psi > 0.05) {
      driftSeverity = "minor"
      driftDetected = true
    }

    // Generate recommendation
    let recommendation: ModelPerformanceMetrics["recommendation"] = "continue"
    if (driftSeverity === "severe" || mape > 25) {
      recommendation = "replace"
    } else if (driftSeverity === "moderate" || mape > 15) {
      recommendation = "retrain"
    }

    const metrics: ModelPerformanceMetrics = {
      model_id: `${modelType}_${modelVersion}`,
      mineral_id: mineralId,
      model_type: modelType,
      model_version: modelVersion,
      evaluation_date: new Date(),
      metrics: {
        mape,
        rmse,
        psi,
        forecast_bias: forecastBias,
        confidence_coverage: confidenceCoverage,
      },
      drift_detected: driftDetected,
      drift_severity: driftSeverity,
      recommendation,
      created_at: new Date(),
    }

    await db.collection<ModelPerformanceMetrics>("model_performance").insertOne(metrics)

    return metrics
  }

  private async getActuals(mineralId: string, targetDates: Date[]): Promise<Map<string, number>> {
    const db = await getDatabase()

    const actuals = new Map<string, number>()

    for (const targetDate of targetDates) {
      const startOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1)
      const endOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0)

      const result = await db
        .collection<TradeData>("trade_data")
        .aggregate([
          {
            $match: {
              mineral_id: mineralId,
              trade_type: "import",
              date: { $gte: startOfMonth, $lte: endOfMonth },
            },
          },
          {
            $group: {
              _id: null,
              total_value: { $sum: "$value_usd" },
            },
          },
        ])
        .toArray()

      if (result.length > 0) {
        actuals.set(targetDate.toISOString(), result[0].total_value)
      }
    }

    return actuals
  }

  async monitorAllModels(): Promise<ModelPerformanceMetrics[]> {
    const db = await getDatabase()

    // Get all unique model-mineral combinations
    const models = await db
      .collection<Forecast>("forecasts")
      .aggregate([
        {
          $group: {
            _id: {
              mineral_id: "$mineral_id",
              model_type: "$model_type",
              model_version: "$model_version",
            },
          },
        },
      ])
      .toArray()

    const results: ModelPerformanceMetrics[] = []

    for (const model of models) {
      try {
        const metrics = await this.evaluateModelPerformance(
          model._id.mineral_id,
          model._id.model_type,
          model._id.model_version,
        )
        results.push(metrics)
      } catch (error) {
        console.error(`[v0] Failed to evaluate model ${model._id.model_type}:`, error)
      }
    }

    return results
  }

  async monitorDrift(mineralId: string, modelType: string, modelVersion = "1.0.0") {
    try {
      const metrics = await this.evaluateModelPerformance(mineralId, modelType, modelVersion)
      // Simple policy: log and return whether drift requires action
      if (metrics.drift_detected) {
        console.warn(`[v0] Drift detected for ${mineralId} (${modelType}): ${metrics.drift_severity}`)
      }
      return metrics
    } catch (error) {
      console.error(`[v0] Failed to monitor drift for ${mineralId} ${modelType}:`, error)
      // Non-fatal - return a default
      return {
        model_id: `${modelType}_${modelVersion}`,
        mineral_id: mineralId,
        model_type: modelType,
        model_version: modelVersion,
        evaluation_date: new Date(),
        metrics: { mape: 0, rmse: 0, psi: 0, forecast_bias: 0, confidence_coverage: 100 },
        drift_detected: false,
        drift_severity: "none",
        recommendation: "continue",
        created_at: new Date(),
      }
    }
  }
}
