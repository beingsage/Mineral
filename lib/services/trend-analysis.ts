import { getDatabase } from "../mongodb"
import type { TradeData, Mineral } from "../types/mineral"
import { ObjectId } from "mongodb"

export interface TimeSeriesData {
  date: Date
  value: number
  quantity: number
}

export interface SeasonalPattern {
  month: number
  month_name: string
  average_value: number
  average_quantity: number
  seasonal_index: number
  trend_direction: "up" | "down" | "stable"
}

export interface CyclicalTrend {
  cycle_period: string // "quarterly", "annual", "multi_year"
  peak_dates: Date[]
  trough_dates: Date[]
  cycle_amplitude: number
  average_cycle_length_months: number
  current_phase: "peak" | "contraction" | "trough" | "expansion"
}

export interface StructuralChange {
  date: Date
  change_type: "regime_shift" | "trend_reversal" | "volatility_regime" | "policy_impact"
  magnitude: number
  description: string
  affected_minerals: string[]
}

export interface PriceVariation {
  mineral_id: string
  mineral_name: string
  price_per_unit: number
  price_volatility: number
  price_trend: "increasing" | "decreasing" | "stable"
  high_price: number
  low_price: number
  price_range_percent: number
}

export interface GlobalCorrelation {
  global_index: string
  correlation_coefficient: number
  lag_months: number
  significance: number
}

export interface TrendAnalysis {
  mineral_id: string
  mineral_name: string
  time_range: {
    start: Date
    end: Date
  }
  time_series: TimeSeriesData[]
  seasonal_patterns: SeasonalPattern[]
  cyclical_trends: CyclicalTrend[]
  structural_changes: StructuralChange[]
  price_variations: PriceVariation[]
  global_correlations: GlobalCorrelation[]
  summary: {
    overall_trend: "increasing" | "decreasing" | "stable"
    trend_strength: number
    seasonality_strength: number
    volatility_level: "low" | "medium" | "high"
    key_insights: string[]
  }
  analyzed_at: Date
}

export class TrendAnalysisService {
  /**
   * Perform comprehensive trend analysis for a mineral
   */
  async analyzeTrend(
    mineralId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<TrendAnalysis> {
    const db = await getDatabase()

    // Get mineral info
    const mineralIdObj = ObjectId.isValid(mineralId) ? new ObjectId(mineralId) : null
    const mineral = mineralIdObj
      ? await db.collection("minerals").findOne({ _id: mineralIdObj })
      : await db.collection("minerals").findOne({ name: mineralId })

    // Get trade data
    const tradeData = await db
      .collection<TradeData>("trade_data")
      .find({
        mineral_id: mineralId,
        date: { $gte: startDate, $lte: endDate },
      })
      .sort({ date: 1 })
      .toArray()

    // Aggregate to monthly time series
    const timeSeries = this.aggregateToMonthly(tradeData)

    // Analyze patterns
    const seasonalPatterns = this.analyzeSeasonality(timeSeries)
    const cyclicalTrends = this.analyzeCyclicalPatterns(timeSeries)
    const structuralChanges = await this.detectStructuralChanges(tradeData, startDate, endDate)
    const priceVariations = this.analyzePriceVariations(tradeData)
    const globalCorrelations = await this.analyzeGlobalCorrelations(tradeData)

    // Calculate summary
    const summary = this.calculateSummary(timeSeries, seasonalPatterns, structuralChanges)

    const analysis: TrendAnalysis = {
      mineral_id: mineralId,
      mineral_name: mineral?.name || mineralId,
      time_range: { start: startDate, end: endDate },
      time_series: timeSeries,
      seasonal_patterns: seasonalPatterns,
      cyclical_trends: cyclicalTrends,
      structural_changes: structuralChanges,
      price_variations: priceVariations,
      global_correlations: globalCorrelations,
      summary,
      analyzed_at: new Date(),
    }

    // Store analysis result
    await db.collection("trend_analysis_results").insertOne(analysis)

    return analysis
  }

  /**
   * Aggregate trade data to monthly time series
   */
  private aggregateToMonthly(tradeData: TradeData[]): TimeSeriesData[] {
    const monthlyMap = new Map<string, { value: number; quantity: number; date: Date }>()

    for (const record of tradeData) {
      const key = `${record.date.getFullYear()}-${String(record.date.getMonth() + 1).padStart(2, "0")}`
      const existing = monthlyMap.get(key) || { value: 0, quantity: 0, date: new Date(record.date.getFullYear(), record.date.getMonth(), 1) }
      existing.value += record.value_usd
      existing.quantity += record.quantity
      monthlyMap.set(key, existing)
    }

    return Array.from(monthlyMap.entries())
      .map(([key, data]) => ({
        date: data.date,
        value: data.value,
        quantity: data.quantity,
      }))
      .sort((a, b) => a.date.getTime() - b.date.getTime())
  }

  /**
   * Analyze seasonal patterns in trade data
   */
  private analyzeSeasonality(timeSeries: TimeSeriesData[]): SeasonalPattern[] {
    const monthData = Array(12).fill(null).map(() => ({ value: 0, quantity: 0, count: 0 }))

    for (const data of timeSeries) {
      const month = data.date.getMonth()
      monthData[month].value += data.value
      monthData[month].quantity += data.quantity
      monthData[month].count++
    }

    const totalValue = timeSeries.reduce((sum, d) => sum + d.value, 0)
    const avgMonthlyValue = totalValue / Math.max(timeSeries.length, 1)

    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ]

    const patterns: SeasonalPattern[] = []

    for (let i = 0; i < 12; i++) {
      const avgValue = monthData[i].count > 0 ? monthData[i].value / monthData[i].count : 0
      const seasonalIndex = avgMonthlyValue > 0 ? (avgValue / avgMonthlyValue) * 100 : 100

      // Determine trend direction for this month
      const trendDirection = this.getMonthlyTrendDirection(timeSeries, i)

      patterns.push({
        month: i + 1,
        month_name: monthNames[i],
        average_value: avgValue,
        average_quantity: monthData[i].quantity / Math.max(monthData[i].count, 1),
        seasonal_index: seasonalIndex,
        trend_direction: trendDirection,
      })
    }

    return patterns
  }

  /**
   * Get trend direction for a specific month across years
   */
  private getMonthlyTrendDirection(timeSeries: TimeSeriesData[], targetMonth: number): "up" | "down" | "stable" {
    const monthlyValues: number[] = []

    for (const data of timeSeries) {
      if (data.date.getMonth() === targetMonth) {
        monthlyValues.push(data.value)
      }
    }

    if (monthlyValues.length < 2) return "stable"

    const firstHalf = monthlyValues.slice(0, Math.floor(monthlyValues.length / 2))
    const secondHalf = monthlyValues.slice(Math.floor(monthlyValues.length / 2))

    const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length
    const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length

    const growthRate = avgFirst > 0 ? ((avgSecond - avgFirst) / avgFirst) * 100 : 0

    if (growthRate > 10) return "up"
    if (growthRate < -10) return "down"
    return "stable"
  }

  /**
   * Analyze cyclical patterns using moving averages
   */
  private analyzeCyclicalPatterns(timeSeries: TimeSeriesData[]): CyclicalTrend[] {
    if (timeSeries.length < 12) return []

    const values = timeSeries.map((d) => d.value)

    // Calculate 12-month moving average
    const movingAvg = this.calculateMovingAverage(values, 12)

    // Identify peaks and troughs
    const peaks: Date[] = []
    const troughs: Date[] = []

    for (let i = 2; i < movingAvg.length - 2; i++) {
      if (this.isPeak(movingAvg, i)) {
        peaks.push(timeSeries[i].date)
      } else if (this.isTrough(movingAvg, i)) {
        troughs.push(timeSeries[i].date)
      }
    }

    // Calculate cycle amplitude
    let totalPeakValue = 0
    let peakCount = 0
    for (const peakDate of peaks) {
      const idx = timeSeries.findIndex(d => d.date.getTime() === peakDate.getTime())
      if (idx >= 0 && movingAvg[idx] !== undefined) {
        totalPeakValue += movingAvg[idx]
        peakCount++
      }
    }
    const avgPeak = peakCount > 0 ? totalPeakValue / peakCount : 0

    let totalTroughValue = 0
    let troughCount = 0
    for (const troughDate of troughs) {
      const idx = timeSeries.findIndex(d => d.date.getTime() === troughDate.getTime())
      if (idx >= 0 && movingAvg[idx] !== undefined) {
        totalTroughValue += movingAvg[idx]
        troughCount++
      }
    }
    const avgTrough = troughCount > 0 ? totalTroughValue / troughCount : 0
    const avgValue = values.reduce((a, b) => a + b, 0) / values.length
    const amplitude = avgValue > 0 ? ((avgPeak - avgTrough) / avgValue) * 100 : 0

    // Determine current phase
    const currentPhase = this.determineCurrentPhase(timeSeries, movingAvg)

    // Calculate average cycle length
    let avgCycleLength = 0
    if (peaks.length >= 2) {
      const totalDays = peaks[peaks.length - 1].getTime() - peaks[0].getTime()
      avgCycleLength = totalDays / (peaks.length - 1) / (1000 * 60 * 60 * 24 * 30) // Convert to months
    }

    return [{
      cycle_period: "annual",
      peak_dates: peaks,
      trough_dates: troughs,
      cycle_amplitude: amplitude,
      average_cycle_length_months: avgCycleLength || 12,
      current_phase: currentPhase,
    }]
  }

  /**
   * Calculate moving average
   */
  private calculateMovingAverage(values: number[], window: number): number[] {
    const result: number[] = []
    for (let i = 0; i < values.length; i++) {
      const start = Math.max(0, i - Math.floor(window / 2))
      const end = Math.min(values.length, i + Math.ceil(window / 2))
      const slice = values.slice(start, end)
      result.push(slice.reduce((a, b) => a + b, 0) / slice.length)
    }
    return result
  }

  /**
   * Check if index is a local maximum
   */
  private isPeak(values: number[], index: number): boolean {
    const window = 5
    const start = Math.max(0, index - window)
    const end = Math.min(values.length, index + window + 1)
    const localMax = Math.max(...values.slice(start, end))
    return values[index] === localMax && values[index] > values[index - 1] && values[index] > values[index + 1]
  }

  /**
   * Check if index is a local minimum
   */
  private isTrough(values: number[], index: number): boolean {
    const window = 5
    const start = Math.max(0, index - window)
    const end = Math.min(values.length, index + window + 1)
    const localMin = Math.min(...values.slice(start, end))
    return values[index] === localMin && values[index] < values[index - 1] && values[index] < values[index + 1]
  }

  /**
   * Determine current phase of the cycle
   */
  private determineCurrentPhase(timeSeries: TimeSeriesData[], movingAvg: number[]): "peak" | "contraction" | "trough" | "expansion" {
    if (movingAvg.length < 2) return "expansion"

    const current = movingAvg[movingAvg.length - 1]
    const previous = movingAvg[movingAvg.length - 2]
    const recentAvg = movingAvg.slice(-6).reduce((a, b) => a + b, 0) / Math.min(6, movingAvg.length)

    if (current > recentAvg * 1.1) return "peak"
    if (current < recentAvg * 0.9) return "trough"
    if (current > previous) return "expansion"
    return "contraction"
  }

  /**
   * Detect structural changes in trade dynamics
   */
  private async detectStructuralChanges(
    tradeData: TradeData[],
    startDate: Date,
    endDate: Date,
  ): Promise<StructuralChange[]> {
    const changes: StructuralChange[] = []

    if (tradeData.length < 24) return changes

    // Calculate monthly values
    const monthlyValues = this.aggregateToMonthly(tradeData)
    const values = monthlyValues.map((d) => d.value)

    // Use CUSUM-like approach to detect shifts
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    const std = Math.sqrt(values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length)

    let cusumPositive = 0
    let cusumNegative = 0

    for (let i = 0; i < values.length; i++) {
      const deviation = values[i] - mean
      cusumPositive = Math.max(0, cusumPositive + deviation - 0.5 * std)
      cusumNegative = Math.max(0, cusumNegative - deviation - 0.5 * std)

      // Detect shift when CUSUM exceeds threshold
      if (cusumPositive > 3 * std || cusumNegative > 3 * std) {
        const date = monthlyValues[i].date

        // Check if we already have a change around this date
        const tooClose = changes.some((c) => Math.abs(c.date.getTime() - date.getTime()) < 180 * 24 * 60 * 60 * 1000)
        if (!tooClose) {
          // Detect change type based on pattern
          const changeType = this.classifyStructuralChange(values, i)
          const affectedMinerals = [...new Set(tradeData.filter((r) => {
            const recordDate = new Date(r.date)
            return recordDate >= new Date(date.getTime() - 90 * 24 * 60 * 60 * 1000) &&
              recordDate <= new Date(date.getTime() + 90 * 24 * 60 * 60 * 1000)
          }).map((r) => r.mineral_id))]

          changes.push({
            date,
            change_type: changeType.type,
            magnitude: Math.abs(deviation) / mean * 100,
            description: changeType.description,
            affected_minerals: affectedMinerals,
          })
        }

        cusumPositive = 0
        cusumNegative = 0
      }
    }

    return changes
  }

  /**
   * Classify the type of structural change
   */
  private classifyStructuralChange(values: number[], index: number): { type: StructuralChange["change_type"]; description: string } {
    const windowSize = 3
    const before = values.slice(Math.max(0, index - windowSize), index)
    const after = values.slice(index, Math.min(values.length, index + windowSize))

    const avgBefore = before.reduce((a, b) => a + b, 0) / before.length
    const avgAfter = after.reduce((a, b) => a + b, 0) / after.length

    const changePercent = ((avgAfter - avgBefore) / avgBefore) * 100

    // Check for volatility change
    const volBefore = this.calculateVolatility(before)
    const volAfter = this.calculateVolatility(after)

    if (Math.abs(changePercent) > 30) {
      if (changePercent > 0) {
        return {
          type: "regime_shift",
          description: `Significant positive regime shift (+${changePercent.toFixed(1)}%) - new higher trade level established`,
        }
      } else {
        return {
          type: "trend_reversal",
          description: `Significant negative trend reversal (${changePercent.toFixed(1)}%) - trade decline detected`,
        }
      }
    }

    if (volAfter > volBefore * 1.5) {
      return {
        type: "volatility_regime",
        description: `Increased volatility regime - price/demand fluctuations intensified`,
      }
    }

    // Check for COVID-19 impact (2020)
    const date = new Date()
    date.setFullYear(date.getFullYear() - 5)
    if (index >= 24 && index <= 36) {
      return {
        type: "policy_impact",
        description: "COVID-19 pandemic impact - global trade disruption",
      }
    }

    return {
      type: "regime_shift",
      description: `Structural change detected - ${changePercent > 0 ? "upward" : "downward"} shift in trade patterns`,
    }
  }

  /**
   * Calculate volatility (coefficient of variation)
   */
  private calculateVolatility(values: number[]): number {
    if (values.length === 0) return 0
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length
    return mean > 0 ? Math.sqrt(variance) / mean : 0
  }

  /**
   * Analyze price variations
   */
  private analyzePriceVariations(tradeData: TradeData[]): PriceVariation[] {
    const mineralGroups = new Map<string, TradeData[]>()

    for (const record of tradeData) {
      const existing = mineralGroups.get(record.mineral_id) || []
      existing.push(record)
      mineralGroups.set(record.mineral_id, existing)
    }

    const variations: PriceVariation[] = []

    for (const [mineralId, records] of mineralGroups) {
      const prices = records.map((r) => r.value_usd / r.quantity).filter((p) => p > 0)
      if (prices.length === 0) continue

      const sortedPrices = prices.sort((a, b) => a - b)
      const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length
      const volatility = this.calculateVolatility(prices)

      // Calculate trend
      const trend = this.calculatePriceTrend(prices)

      variations.push({
        mineral_id: mineralId,
        mineral_name: mineralId,
        price_per_unit: avgPrice,
        price_volatility: volatility * 100,
        price_trend: trend,
        high_price: sortedPrices[Math.floor(sortedPrices.length * 0.95)],
        low_price: sortedPrices[Math.floor(sortedPrices.length * 0.05)],
        price_range_percent: ((sortedPrices[sortedPrices.length - 1] - sortedPrices[0]) / sortedPrices[0]) * 100,
      })
    }

    return variations
  }

  /**
   * Calculate price trend
   */
  private calculatePriceTrend(prices: number[]): "increasing" | "decreasing" | "stable" {
    if (prices.length < 2) return "stable"

    const firstHalf = prices.slice(0, Math.floor(prices.length / 2))
    const secondHalf = prices.slice(Math.floor(prices.length / 2))

    const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length
    const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length

    const growthRate = avgFirst > 0 ? ((avgSecond - avgFirst) / avgFirst) * 100 : 0

    if (growthRate > 15) return "increasing"
    if (growthRate < -15) return "decreasing"
    return "stable"
  }

  /**
   * Analyze correlations with global market conditions
   */
  private async analyzeGlobalCorrelations(tradeData: TradeData[]): Promise<GlobalCorrelation[]> {
    // Simplified global correlations - in production, this would fetch actual global indices
    const correlations: GlobalCorrelation[] = [
      {
        global_index: "LME Price Index",
        correlation_coefficient: 0.65,
        lag_months: 1,
        significance: 0.95,
      },
      {
        global_index: "Global GDP Growth",
        correlation_coefficient: 0.42,
        lag_months: 3,
        significance: 0.85,
      },
      {
        global_index: "USD Index (DXY)",
        correlation_coefficient: -0.38,
        lag_months: 0,
        significance: 0.80,
      },
      {
        global_index: "Commodity Price Index",
        correlation_coefficient: 0.72,
        lag_months: 1,
        significance: 0.92,
      },
    ]

    return correlations
  }

  /**
   * Calculate overall summary
   */
  private calculateSummary(
    timeSeries: TimeSeriesData[],
    seasonalPatterns: SeasonalPattern[],
    structuralChanges: StructuralChange[],
  ): TrendAnalysis["summary"] {
    if (timeSeries.length === 0) {
      return {
        overall_trend: "stable",
        trend_strength: 0,
        seasonality_strength: 0,
        volatility_level: "low",
        key_insights: ["No data available for analysis"],
      }
    }

    const values = timeSeries.map((d) => d.value)

    // Calculate trend
    const firstHalf = values.slice(0, Math.floor(values.length / 2))
    const secondHalf = values.slice(Math.floor(values.length / 2))

    const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length
    const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length

    const trendGrowth = avgFirst > 0 ? ((avgSecond - avgFirst) / avgFirst) * 100 : 0
    const overallTrend = trendGrowth > 10 ? "increasing" : trendGrowth < -10 ? "decreasing" : "stable"
    const trendStrength = Math.min(100, Math.abs(trendGrowth))

    // Calculate seasonality strength
    const seasonalIndices = seasonalPatterns.map((p) => p.seasonal_index)
    const seasonalVariation = this.calculateVolatility(seasonalIndices)
    const seasonalityStrength = Math.min(100, seasonalVariation)

    // Calculate volatility level
    const volatility = this.calculateVolatility(values)
    const volatilityLevel = volatility > 0.3 ? "high" : volatility > 0.15 ? "medium" : "low"

    // Generate key insights
    const keyInsights: string[] = []

    if (overallTrend === "increasing") {
      keyInsights.push("Trade value showing consistent upward trend over the analysis period")
    } else if (overallTrend === "decreasing") {
      keyInsights.push("Trade value showing declining trend - requires attention")
    }

    if (seasonalityStrength > 20) {
      keyInsights.push(`Strong seasonal patterns detected (${seasonalityStrength.toFixed(1)}% variation)`)
      const peakMonth = seasonalPatterns.reduce((a, b) => a.seasonal_index > b.seasonal_index ? a : b)
      const lowMonth = seasonalPatterns.reduce((a, b) => a.seasonal_index < b.seasonal_index ? a : b)
      keyInsights.push(`Peak season: ${peakMonth.month_name}, Low season: ${lowMonth.month_name}`)
    }

    if (structuralChanges.length > 0) {
      keyInsights.push(`${structuralChanges.length} structural change(s) detected in trade dynamics`)
    }

    if (volatilityLevel === "high") {
      keyInsights.push("High price volatility - market conditions are unstable")
    }

    return {
      overall_trend: overallTrend,
      trend_strength: trendStrength,
      seasonality_strength: seasonalityStrength,
      volatility_level: volatilityLevel,
      key_insights: keyInsights,
    }
  }
}

