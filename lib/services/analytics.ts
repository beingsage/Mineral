import { getDatabase } from "../mongodb"
import type { TradeData } from "../types/mineral"
import type { TrendAnalysis, CorrelationMatrix } from "../types/analytics"

export class AnalyticsService {
  async analyzeTrend(
    mineralId: string,
    startDate: Date,
    endDate: Date,
    period: "monthly" | "quarterly" | "yearly",
  ): Promise<TrendAnalysis> {
    const db = await getDatabase()

    const timeSeries = await db
      .collection<TradeData>("trade_data")
      .aggregate([
        {
          $match: {
            mineral_id: mineralId,
            date: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$date" },
              month: { $month: "$date" },
            },
            total_value: { $sum: "$value_usd" },
            total_quantity: { $sum: "$quantity" },
          },
        },
        {
          $sort: { "_id.year": 1, "_id.month": 1 },
        },
      ])
      .toArray()

    if (timeSeries.length < 3) {
      return {
        mineral_id: mineralId,
        period,
        start_date: startDate,
        end_date: endDate,
        trend_direction: "stable",
        growth_rate: 0,
        seasonality_detected: false,
        structural_breaks: [],
        created_at: new Date(),
      }
    }

    const values = timeSeries.map((t) => t.total_value)
    const growthRate = this.calculateGrowthRate(values)
    const trendDirection = growthRate > 5 ? "increasing" : growthRate < -5 ? "decreasing" : "stable"
    const seasonalityDetected = this.detectSeasonality(values)

    const analysis: TrendAnalysis = {
      mineral_id: mineralId,
      period,
      start_date: startDate,
      end_date: endDate,
      trend_direction: trendDirection,
      growth_rate: growthRate,
      seasonality_detected: seasonalityDetected,
      structural_breaks: [],
      created_at: new Date(),
    }

    await db.collection<TrendAnalysis>("trend_analysis").insertOne(analysis)

    return analysis
  }

  private calculateGrowthRate(values: number[]): number {
    if (values.length < 2) return 0

    const firstHalf = values.slice(0, Math.floor(values.length / 2))
    const secondHalf = values.slice(Math.floor(values.length / 2))

    const avgFirst = firstHalf.reduce((sum, v) => sum + v, 0) / firstHalf.length
    const avgSecond = secondHalf.reduce((sum, v) => sum + v, 0) / secondHalf.length

    return ((avgSecond - avgFirst) / avgFirst) * 100
  }

  private detectSeasonality(values: number[]): boolean {
    if (values.length < 12) return false

    const monthlyAvgs = Array(12).fill(0)
    const monthlyCounts = Array(12).fill(0)

    values.forEach((val, idx) => {
      const month = idx % 12
      monthlyAvgs[month] += val
      monthlyCounts[month]++
    })

    for (let i = 0; i < 12; i++) {
      if (monthlyCounts[i] > 0) {
        monthlyAvgs[i] /= monthlyCounts[i]
      }
    }

    const overallAvg = monthlyAvgs.reduce((sum, v) => sum + v, 0) / 12
    const variance = monthlyAvgs.reduce((sum, v) => sum + Math.pow(v - overallAvg, 2), 0) / 12
    const coefficientOfVariation = Math.sqrt(variance) / overallAvg

    return coefficientOfVariation > 0.15
  }

  async calculateCorrelationMatrix(mineralIds: string[], startDate: Date, endDate: Date): Promise<CorrelationMatrix> {
    const db = await getDatabase()

    const mineralData = await Promise.all(
      mineralIds.map(async (id) => {
        const data = await db
          .collection<TradeData>("trade_data")
          .aggregate([
            {
              $match: {
                mineral_id: id,
                date: { $gte: startDate, $lte: endDate },
              },
            },
            {
              $group: {
                _id: {
                  year: { $year: "$date" },
                  month: { $month: "$date" },
                },
                total_value: { $sum: "$value_usd" },
              },
            },
            {
              $sort: { "_id.year": 1, "_id.month": 1 },
            },
          ])
          .toArray()

        return data.map((d) => d.total_value)
      }),
    )

    const correlationValues = this.computeCorrelationMatrix(mineralData)

    const matrix: CorrelationMatrix = {
      minerals: mineralIds,
      correlation_values: correlationValues,
      date_range: { start: startDate, end: endDate },
      created_at: new Date(),
    }

    await db.collection<CorrelationMatrix>("correlation_matrices").insertOne(matrix)

    return matrix
  }

  private computeCorrelationMatrix(data: number[][]): number[][] {
    const n = data.length
    const matrix: number[][] = Array(n)
      .fill(0)
      .map(() => Array(n).fill(0))

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i === j) {
          matrix[i][j] = 1
        } else {
          matrix[i][j] = this.pearsonCorrelation(data[i], data[j])
        }
      }
    }

    return matrix
  }

  private pearsonCorrelation(x: number[], y: number[]): number {
    const n = Math.min(x.length, y.length)
    if (n === 0) return 0

    const xSlice = x.slice(0, n)
    const ySlice = y.slice(0, n)

    const xMean = xSlice.reduce((sum, v) => sum + v, 0) / n
    const yMean = ySlice.reduce((sum, v) => sum + v, 0) / n

    let numerator = 0
    let xDenominator = 0
    let yDenominator = 0

    for (let i = 0; i < n; i++) {
      const xDiff = xSlice[i] - xMean
      const yDiff = ySlice[i] - yMean
      numerator += xDiff * yDiff
      xDenominator += xDiff * xDiff
      yDenominator += yDiff * yDiff
    }

    const denominator = Math.sqrt(xDenominator * yDenominator)
    return denominator === 0 ? 0 : numerator / denominator
  }

  async performANOVA(
    mineralId: string,
    countries: string[],
    startDate: Date,
    endDate: Date,
  ): Promise<{
    f_statistic: number
    p_value: number
    significant: boolean
    country_means: Record<string, number>
    analysis_date: Date
  }> {
    const db = await getDatabase()

    // Get data for each country
    const countryData: Record<string, number[]> = {}

    for (const country of countries) {
      const data = await db
        .collection<TradeData>("trade_data")
        .find({
          mineral_id: mineralId,
          partner_country: country,
          trade_type: "import",
          date: { $gte: startDate, $lte: endDate },
        })
        .toArray()

      countryData[country] = data.map((d) => d.value_usd)
    }

    // Calculate ANOVA
    const result = this.calculateANOVA(countryData)

    // Store analysis
    await db.collection("anova_analysis").insertOne({
      mineral_id: mineralId,
      countries,
      date_range: { start: startDate, end: endDate },
      ...result,
      created_at: new Date(),
    })

    return result
  }

  private calculateANOVA(groups: Record<string, number[]>): {
    f_statistic: number
    p_value: number
    significant: boolean
    country_means: Record<string, number>
  } {
    const groupNames = Object.keys(groups)
    const allValues: number[] = []
    const groupMeans: Record<string, number> = {}
    const groupSizes: Record<string, number> = {}

    // Calculate group means and collect all values
    for (const [name, values] of Object.entries(groups)) {
      if (values.length === 0) continue

      const sum = values.reduce((acc, v) => acc + v, 0)
      groupMeans[name] = sum / values.length
      groupSizes[name] = values.length
      allValues.push(...values)
    }

    if (allValues.length === 0) {
      return {
        f_statistic: 0,
        p_value: 1,
        significant: false,
        country_means: groupMeans,
      }
    }

    // Grand mean
    const grandMean = allValues.reduce((acc, v) => acc + v, 0) / allValues.length

    // Between-group sum of squares (SSB)
    let ssb = 0
    for (const [name, mean] of Object.entries(groupMeans)) {
      ssb += groupSizes[name] * Math.pow(mean - grandMean, 2)
    }

    // Within-group sum of squares (SSW)
    let ssw = 0
    for (const [name, values] of Object.entries(groups)) {
      const mean = groupMeans[name]
      for (const value of values) {
        ssw += Math.pow(value - mean, 2)
      }
    }

    // Degrees of freedom
    const k = groupNames.length // number of groups
    const n = allValues.length // total observations
    const dfb = k - 1 // between groups
    const dfw = n - k // within groups

    // Mean squares
    const msb = ssb / dfb
    const msw = ssw / dfw

    // F-statistic
    const fStatistic = msb / msw

    // Approximate p-value using F-distribution
    // For simplicity, using critical value at α = 0.05
    const pValue = this.fDistributionPValue(fStatistic, dfb, dfw)

    return {
      f_statistic: fStatistic,
      p_value: pValue,
      significant: pValue < 0.05,
      country_means: groupMeans,
    }
  }

  private fDistributionPValue(f: number, df1: number, df2: number): number {
    // Simplified p-value approximation
    // For production, use a proper statistical library
    if (f < 1) return 1
    if (f > 10) return 0.001
    if (f > 5) return 0.01
    if (f > 3) return 0.05
    if (f > 2) return 0.1
    return 0.2
  }

  async testTrendSignificance(
    mineralId: string,
    startDate: Date,
    endDate: Date,
    hypothesisType: "increasing" | "decreasing" | "no_change",
  ): Promise<{
    test_statistic: number
    p_value: number
    reject_null: boolean
    conclusion: string
  }> {
    const db = await getDatabase()

    const timeSeries = await db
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
            _id: {
              year: { $year: "$date" },
              month: { $month: "$date" },
            },
            total_value: { $sum: "$value_usd" },
          },
        },
        {
          $sort: { "_id.year": 1, "_id.month": 1 },
        },
      ])
      .toArray()

    const values = timeSeries.map((t) => t.total_value)
    const result = this.mannKendallTest(values, hypothesisType)

    // Store result
    await db.collection("hypothesis_tests").insertOne({
      mineral_id: mineralId,
      date_range: { start: startDate, end: endDate },
      hypothesis_type: hypothesisType,
      ...result,
      created_at: new Date(),
    })

    return result
  }

  /**
   * Public helper to run a Mann-Kendall style test over a recent window (default 3 years).
   */
  async performMannKendallTest(mineralId: string, tradeType: "import" | "export" = "import") {
    const endDate = new Date()
    const startDate = new Date()
    startDate.setFullYear(startDate.getFullYear() - 3)

    // Use 'no_change' null hypothesis by default
    return this.testTrendSignificance(mineralId, startDate, endDate, "no_change")
  }

  private mannKendallTest(
    values: number[],
    hypothesisType: "increasing" | "decreasing" | "no_change",
  ): {
    test_statistic: number
    p_value: number
    reject_null: boolean
    conclusion: string
  } {
    const n = values.length
    if (n < 3) {
      return {
        test_statistic: 0,
        p_value: 1,
        reject_null: false,
        conclusion: "Insufficient data for trend test",
      }
    }

    // Calculate S statistic
    let s = 0
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        if (values[j] > values[i]) s++
        else if (values[j] < values[i]) s--
      }
    }

    // Calculate variance
    const varS = (n * (n - 1) * (2 * n + 5)) / 18

    // Calculate Z-score
    let z = 0
    if (s > 0) z = (s - 1) / Math.sqrt(varS)
    else if (s < 0) z = (s + 1) / Math.sqrt(varS)

    // Two-tailed p-value (simplified normal approximation)
    const pValue = 2 * (1 - this.normalCDF(Math.abs(z)))

    let conclusion = ""
    const rejectNull = pValue < 0.05

    if (rejectNull) {
      if (hypothesisType === "increasing" && z > 0) {
        conclusion = "Significant increasing trend detected"
      } else if (hypothesisType === "decreasing" && z < 0) {
        conclusion = "Significant decreasing trend detected"
      } else {
        conclusion = "Trend detected but not in hypothesized direction"
      }
    } else {
      conclusion = "No significant trend detected"
    }

    return {
      test_statistic: z,
      p_value: pValue,
      reject_null: rejectNull,
      conclusion,
    }
  }

  private normalCDF(z: number): number {
    // Approximation of cumulative distribution function for standard normal
    const t = 1 / (1 + 0.2316419 * Math.abs(z))
    const d = 0.3989423 * Math.exp((-z * z) / 2)
    const probability = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))))

    return z > 0 ? 1 - probability : probability
  }
}
