import { getDb } from "../mongodb"

interface VolatilityForecast {
  mineral_id: string
  forecast_date: Date
  volatility_metrics: {
    historical_volatility_30d: number
    historical_volatility_90d: number
    implied_volatility: number
    garch_forecast: number
  }
  risk_levels: {
    current: "low" | "medium" | "high" | "extreme"
    next_30_days: "low" | "medium" | "high" | "extreme"
    next_90_days: "low" | "medium" | "high" | "extreme"
  }
  value_at_risk: {
    var_95: number
    var_99: number
    conditional_var_95: number
  }
  stress_scenarios: {
    scenario: string
    probability: number
    impact_percent: number
  }[]
  created_at: Date
}

export class PriceVolatilityForecastingService {
  static async forecastVolatility(mineralId: string): Promise<VolatilityForecast> {
    const db = await getDb()

    // Get historical price data
    const trades = await db.collection("trade_data").find({ mineral_id: mineralId }).sort({ date: 1 }).toArray()

    if (trades.length < 30) {
      throw new Error("Insufficient data for volatility forecasting (need at least 30 data points)")
    }

    // Calculate returns
    const prices = trades.map((t) => t.unit_price).filter((p) => p > 0)
    const returns = []
    for (let i = 1; i < prices.length; i++) {
      returns.push(Math.log(prices[i] / prices[i - 1]))
    }

    // Calculate historical volatilities
    const vol30d = this.calculateVolatility(returns.slice(-30))
    const vol90d = this.calculateVolatility(returns.slice(-90))

    // GARCH(1,1) forecast
    const garchForecast = this.garchForecast(returns)

    // Implied volatility (simplified - would use options data in production)
    const impliedVol = this.estimateImpliedVolatility(returns)

    // Calculate VaR
    const var95 = this.calculateVaR(returns, 0.95)
    const var99 = this.calculateVaR(returns, 0.99)
    const cvar95 = this.calculateCVaR(returns, 0.95)

    // Determine risk levels
    const currentRisk = this.classifyRisk(vol30d)
    const next30Risk = this.classifyRisk(garchForecast)
    const next90Risk = this.classifyRisk(vol90d)

    // Generate stress scenarios
    const stressScenarios = this.generateStressScenarios(mineralId, returns)

    const forecast: VolatilityForecast = {
      mineral_id: mineralId,
      forecast_date: new Date(),
      volatility_metrics: {
        historical_volatility_30d: vol30d,
        historical_volatility_90d: vol90d,
        implied_volatility: impliedVol,
        garch_forecast: garchForecast,
      },
      risk_levels: {
        current: currentRisk,
        next_30_days: next30Risk,
        next_90_days: next90Risk,
      },
      value_at_risk: {
        var_95: var95,
        var_99: var99,
        conditional_var_95: cvar95,
      },
      stress_scenarios: stressScenarios,
      created_at: new Date(),
    }

    // Store forecast
    await db.collection("volatility_forecasts").insertOne(forecast)

    return forecast
  }

  /** Instance wrapper to support instance-level calls */
  async forecastVolatility(mineralId: string) {
    return PriceVolatilityForecastingService.forecastVolatility(mineralId)
  }

  private static calculateVolatility(returns: number[]): number {
    if (returns.length === 0) return 0

    const mean = returns.reduce((sum, r) => sum + r, 0) / returns.length
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / returns.length

    // Annualized volatility (assuming daily data)
    return Math.sqrt(variance * 252)
  }

  private static garchForecast(returns: number[]): number {
    // Simplified GARCH(1,1) implementation
    // ω + α * ε²(t-1) + β * σ²(t-1)
    const omega = 0.000001
    const alpha = 0.1
    const beta = 0.85

    const recentReturns = returns.slice(-30)
    const mean = recentReturns.reduce((sum, r) => sum + r, 0) / recentReturns.length

    let sigma2 = this.calculateVolatility(recentReturns) ** 2 / 252 // Daily variance

    for (let i = 0; i < recentReturns.length; i++) {
      const epsilon2 = Math.pow(recentReturns[i] - mean, 2)
      sigma2 = omega + alpha * epsilon2 + beta * sigma2
    }

    // Forecast next period
    const forecastSigma2 = omega + (alpha + beta) * sigma2

    // Annualize
    return Math.sqrt(forecastSigma2 * 252)
  }

  private static estimateImpliedVolatility(returns: number[]): number {
    // Simplified implied volatility estimation
    // In production, would use options market data
    const historicalVol = this.calculateVolatility(returns.slice(-30))
    const recentVol = this.calculateVolatility(returns.slice(-10))

    // Weight recent more heavily
    return historicalVol * 0.6 + recentVol * 0.4
  }

  private static calculateVaR(returns: number[], confidence: number): number {
    const sorted = [...returns].sort((a, b) => a - b)
    const index = Math.floor((1 - confidence) * sorted.length)
    return sorted[index] || 0
  }

  private static calculateCVaR(returns: number[], confidence: number): number {
    const sorted = [...returns].sort((a, b) => a - b)
    const varIndex = Math.floor((1 - confidence) * sorted.length)
    const tailReturns = sorted.slice(0, varIndex + 1)
    return tailReturns.reduce((sum, r) => sum + r, 0) / tailReturns.length
  }

  private static classifyRisk(volatility: number): "low" | "medium" | "high" | "extreme" {
    if (volatility < 0.15) return "low"
    if (volatility < 0.3) return "medium"
    if (volatility < 0.5) return "high"
    return "extreme"
  }

  private static generateStressScenarios(mineralId: string, returns: number[]): any[] {
    const scenarios = [
      {
        scenario: "Global recession",
        probability: 0.15,
        impact_percent: -30,
      },
      {
        scenario: "Supply chain disruption",
        probability: 0.25,
        impact_percent: 45,
      },
      {
        scenario: "Geopolitical conflict",
        probability: 0.2,
        impact_percent: 60,
      },
      {
        scenario: "Technology substitution",
        probability: 0.1,
        impact_percent: -40,
      },
      {
        scenario: "Extreme weather event",
        probability: 0.15,
        impact_percent: 35,
      },
    ]

    return scenarios
  }

  static async getVolatilityHistory(mineralId: string, limit = 10): Promise<VolatilityForecast[]> {
    const db = await getDb()
    return db
      .collection("volatility_forecasts")
      .find({ mineral_id: mineralId })
      .sort({ created_at: -1 })
      .limit(limit)
      .toArray() as any
  }
}
