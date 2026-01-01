import { getDatabase } from "../mongodb"
import type { TradeData } from "../types/mineral"

export interface Feature {
  _id?: string
  mineral_id: string
  date: Date
  feature_name: string
  feature_value: number
  feature_version: string
  metadata?: Record<string, any>
  created_at: Date
}

export interface FeatureSet {
  _id?: string
  mineral_id: string
  date_range: { start: Date; end: Date }
  features: {
    import_volume: number
    export_volume: number
    import_value: number
    export_value: number
    unit_price: number
    dependency_ratio: number
    volatility_index: number
    mom_growth: number // month-over-month
    yoy_growth: number // year-over-year
    moving_avg_3m: number
    moving_avg_6m: number
    moving_avg_12m: number
  }
  version: string
  created_at: Date
}

export class FeatureStoreService {
  async generateFeatures(mineralId: string, startDate: Date, endDate: Date): Promise<FeatureSet[]> {
    const db = await getDatabase()

    // Get all trade data for the mineral
    const tradeData = await db
      .collection<TradeData>("trade_data")
      .find({
        mineral_id: mineralId,
        date: { $gte: startDate, $lte: endDate },
      })
      .sort({ date: 1 })
      .toArray()

    if (tradeData.length === 0) {
      return []
    }

    // Group by month
    const monthlyData = this.groupByMonth(tradeData)
    const featureSets: FeatureSet[] = []

    // Generate features for each month
    for (let i = 0; i < monthlyData.length; i++) {
      const current = monthlyData[i]
      const previous = i > 0 ? monthlyData[i - 1] : null
      const yearAgo = i >= 12 ? monthlyData[i - 12] : null

      // Calculate moving averages
      const ma3m = this.calculateMovingAverage(monthlyData, i, 3)
      const ma6m = this.calculateMovingAverage(monthlyData, i, 6)
      const ma12m = this.calculateMovingAverage(monthlyData, i, 12)

      // Calculate growth rates
      const momGrowth = previous ? ((current.import_value - previous.import_value) / previous.import_value) * 100 : 0
      const yoyGrowth = yearAgo ? ((current.import_value - yearAgo.import_value) / yearAgo.import_value) * 100 : 0

      // Calculate volatility (standard deviation of last 6 months)
      const volatility = this.calculateVolatility(monthlyData, i, 6)

      // Calculate dependency ratio (imports / (imports + domestic production))
      // For now, assuming no domestic production data, so it's 100%
      const dependencyRatio = 100

      const featureSet: FeatureSet = {
        mineral_id: mineralId,
        date_range: {
          start: current.date,
          end: new Date(current.date.getFullYear(), current.date.getMonth() + 1, 0),
        },
        features: {
          import_volume: current.import_quantity,
          export_volume: current.export_quantity,
          import_value: current.import_value,
          export_value: current.export_value,
          unit_price: current.import_quantity > 0 ? current.import_value / current.import_quantity : 0,
          dependency_ratio: dependencyRatio,
          volatility_index: volatility,
          mom_growth: momGrowth,
          yoy_growth: yoyGrowth,
          moving_avg_3m: ma3m,
          moving_avg_6m: ma6m,
          moving_avg_12m: ma12m,
        },
        version: "1.0.0",
        created_at: new Date(),
      }

      featureSets.push(featureSet)
    }

    // Store features
    await db.collection<FeatureSet>("feature_store").insertMany(featureSets)

    return featureSets
  }

  async getFeatures(mineralId: string, startDate: Date, endDate: Date, version?: string): Promise<FeatureSet[]> {
    const db = await getDatabase()

    const query: any = {
      mineral_id: mineralId,
      "date_range.start": { $gte: startDate },
      "date_range.end": { $lte: endDate },
    }

    if (version) {
      query.version = version
    }

    const features = await db
      .collection<FeatureSet>("feature_store")
      .find(query)
      .sort({ "date_range.start": 1 })
      .toArray()

    return features
  }

  async getLatestFeatures(mineralId: string, limit = 12): Promise<FeatureSet[]> {
    const db = await getDatabase()

    const features = await db
      .collection<FeatureSet>("feature_store")
      .find({ mineral_id: mineralId })
      .sort({ "date_range.start": -1 })
      .limit(limit)
      .toArray()

    return features.reverse()
  }

  private groupByMonth(tradeData: TradeData[]): any[] {
    const monthlyMap = new Map<string, any>()

    for (const trade of tradeData) {
      const key = `${trade.date.getFullYear()}-${trade.date.getMonth()}`

      if (!monthlyMap.has(key)) {
        monthlyMap.set(key, {
          date: new Date(trade.date.getFullYear(), trade.date.getMonth(), 1),
          import_value: 0,
          export_value: 0,
          import_quantity: 0,
          export_quantity: 0,
        })
      }

      const monthData = monthlyMap.get(key)
      if (trade.trade_type === "import") {
        monthData.import_value += trade.value_usd
        monthData.import_quantity += trade.quantity
      } else {
        monthData.export_value += trade.value_usd
        monthData.export_quantity += trade.quantity
      }
    }

    return Array.from(monthlyMap.values()).sort((a, b) => a.date.getTime() - b.date.getTime())
  }

  private calculateMovingAverage(data: any[], currentIndex: number, window: number): number {
    const start = Math.max(0, currentIndex - window + 1)
    const slice = data.slice(start, currentIndex + 1)
    const sum = slice.reduce((acc, d) => acc + d.import_value, 0)
    return slice.length > 0 ? sum / slice.length : 0
  }

  private calculateVolatility(data: any[], currentIndex: number, window: number): number {
    const start = Math.max(0, currentIndex - window + 1)
    const slice = data.slice(start, currentIndex + 1)

    if (slice.length < 2) return 0

    const values = slice.map((d) => d.import_value)
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length
    const stdDev = Math.sqrt(variance)

    return mean > 0 ? (stdDev / mean) * 100 : 0
  }
}
