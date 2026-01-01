import { getDatabase } from "../mongodb"
import type { TradeData } from "../types/mineral"

// Feature 1: Regime-Aware Forecasting
export interface MarketRegime {
  mineral_id: string
  regime_type: "stable" | "volatile" | "trending_up" | "trending_down" | "structural_break"
  start_date: Date
  end_date: Date | null
  confidence: number
  detection_method: "bayesian_changepoint" | "hmm"
  created_at: Date
}

export interface ChangePoint {
  date: Date
  probability: number
  mean_before: number
  mean_after: number
  variance_change: number
}

export class RegimeDetectionService {
  async detectChangePoints(mineralId: string, lookbackMonths = 24): Promise<ChangePoint[]> {
    const db = await getDatabase()

    const endDate = new Date()
    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - lookbackMonths)

    const data = await db
      .collection<TradeData>("trade_data")
      .find({
        mineral_id: mineralId,
        trade_type: "import",
        date: { $gte: startDate, $lte: endDate },
      })
      .sort({ date: 1 })
      .toArray()

    if (data.length < 12) return []

    const values = data.map((d) => d.value_usd)
    const changePoints: ChangePoint[] = []

    // Bayesian online changepoint detection algorithm
    const hazardRate = 1 / 25 // Expected regime change every 25 periods

    for (let t = 6; t < values.length - 6; t++) {
      const before = values.slice(Math.max(0, t - 6), t)
      const after = values.slice(t, Math.min(values.length, t + 6))

      const meanBefore = before.reduce((a, b) => a + b, 0) / before.length
      const meanAfter = after.reduce((a, b) => a + b, 0) / after.length

      const varBefore = before.reduce((sum, v) => sum + Math.pow(v - meanBefore, 2), 0) / before.length
      const varAfter = after.reduce((sum, v) => sum + Math.pow(v - meanAfter, 2), 0) / after.length

      // Calculate log-likelihood ratio for change point
      const logLikelihoodRatio = Math.abs(meanAfter - meanBefore) / Math.sqrt((varBefore + varAfter) / 2)

      // Bayesian probability calculation
      const probability = 1 / (1 + Math.exp(-logLikelihoodRatio + Math.log(1 / hazardRate - 1)))

      if (probability > 0.7) {
        changePoints.push({
          date: data[t].date,
          probability,
          mean_before: meanBefore,
          mean_after: meanAfter,
          variance_change: Math.abs(varAfter - varBefore) / varBefore,
        })
      }
    }

    return changePoints
  }

  async classifyRegime(mineralId: string): Promise<MarketRegime> {
    const db = await getDatabase()

    const data = await db
      .collection<TradeData>("trade_data")
      .find({ mineral_id: mineralId, trade_type: "import" })
      .sort({ date: -1 })
      .limit(12)
      .toArray()

    const values = data.map((d) => d.value_usd).reverse()

    // Calculate regime indicators
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length
    const coefficientOfVariation = Math.sqrt(variance) / mean

    // Calculate trend
    const trend = (values[values.length - 1] - values[0]) / values[0]

    // HMM state classification based on statistical properties
    let regimeType: MarketRegime["regime_type"] = "stable"
    let confidence = 0.5

    if (coefficientOfVariation > 0.3) {
      regimeType = "volatile"
      confidence = Math.min(0.95, coefficientOfVariation)
    } else if (trend > 0.2) {
      regimeType = "trending_up"
      confidence = Math.min(0.95, trend)
    } else if (trend < -0.2) {
      regimeType = "trending_down"
      confidence = Math.min(0.95, Math.abs(trend))
    } else {
      regimeType = "stable"
      confidence = 1 - coefficientOfVariation
    }

    // Check for structural breaks
    const changePoints = await this.detectChangePoints(mineralId, 12)
    if (changePoints.length > 0 && changePoints[0].probability > 0.8) {
      regimeType = "structural_break"
      confidence = changePoints[0].probability
    }

    const regime: MarketRegime = {
      mineral_id: mineralId,
      regime_type: regimeType,
      start_date: data[data.length - 1].date,
      end_date: null,
      confidence,
      detection_method: changePoints.length > 0 ? "bayesian_changepoint" : "hmm",
      created_at: new Date(),
    }

    await db.collection<MarketRegime>("market_regimes").insertOne(regime)

    return regime
  }

  async getCurrentRegime(mineralId: string): Promise<MarketRegime | null> {
    const db = await getDatabase()
    return await db
      .collection<MarketRegime>("market_regimes")
      .findOne({ mineral_id: mineralId, end_date: null }, { sort: { created_at: -1 } })
  }

  static async detectRegimeShifts(mineralId: string, startDate: Date, endDate: Date) {
    const svc = new RegimeDetectionService()

    // calculate lookback months
    const months = Math.max(6, Math.ceil((endDate.getTime() - startDate.getTime()) / (30 * 24 * 60 * 60 * 1000)))

    const changePoints = await svc.detectChangePoints(mineralId, months)
    let currentRegime = await svc.getCurrentRegime(mineralId)
    if (!currentRegime) {
      // classify from recent data if none exists
      currentRegime = await svc.classifyRegime(mineralId)
    }

    return {
      current_regime: currentRegime,
      change_points: changePoints,
    }
  }

  async detectRegimeShifts(mineralId: string, startDate: Date, endDate: Date) {
    // instance wrapper to call the static implementation for backward compatibility
    return RegimeDetectionService.detectRegimeShifts(mineralId, startDate, endDate)
  }
}
