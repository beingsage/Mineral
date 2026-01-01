import { getDb } from "../mongodb"

interface Anomaly {
  type: "price_spike" | "volume_drop" | "new_supplier" | "sudden_concentration" | "unit_inconsistency"
  severity: "low" | "medium" | "high" | "critical"
  description: string
  detected_at: Date
  data_point: any
  expected_range: { min: number; max: number }
  actual_value: number
  z_score: number
  requires_investigation: boolean
}

interface AnomalyReport {
  mineral_id: string
  period: { start: Date; end: Date }
  anomalies: Anomaly[]
  total_anomalies: number
  critical_count: number
  auto_corrections_applied: number
  manual_review_required: number
  created_at: Date
}

export class TradeAnomalyDetectionService {
  static async detectAnomalies(mineralId: string, startDate: Date, endDate: Date): Promise<AnomalyReport> {
    const db = await getDb()

    // Get trade data for the period
    const tradeData = await db
      .collection("trade_data")
      .find({
        mineral_id: mineralId,
        date: { $gte: startDate, $lte: endDate },
      })
      .sort({ date: 1 })
      .toArray()

    const anomalies: Anomaly[] = []

    // 1. Price anomaly detection using Z-score
    const priceAnomalies = this.detectPriceAnomalies(tradeData)
    anomalies.push(...priceAnomalies)

    // 2. Volume anomaly detection
    const volumeAnomalies = this.detectVolumeAnomalies(tradeData)
    anomalies.push(...volumeAnomalies)

    // 3. New supplier detection
    const supplierAnomalies = await this.detectNewSuppliers(tradeData, mineralId, db)
    anomalies.push(...supplierAnomalies)

    // 4. Concentration anomalies
    const concentrationAnomalies = this.detectConcentrationAnomalies(tradeData)
    anomalies.push(...concentrationAnomalies)

    // 5. Unit inconsistency detection
    const unitAnomalies = this.detectUnitInconsistencies(tradeData)
    anomalies.push(...unitAnomalies)

    // Count anomalies by severity
    const criticalCount = anomalies.filter((a) => a.severity === "critical").length
    const manualReviewRequired = anomalies.filter((a) => a.requires_investigation).length

    const report: AnomalyReport = {
      mineral_id: mineralId,
      period: { start: startDate, end: endDate },
      anomalies,
      total_anomalies: anomalies.length,
      critical_count: criticalCount,
      auto_corrections_applied: 0,
      manual_review_required: manualReviewRequired,
      created_at: new Date(),
    }

    // Store report
    await db.collection("anomaly_reports").insertOne(report)

    return report
  }

  /** Instance wrapper to support instance-level calls */
  async detectAnomalies(mineralId: string, startDate: Date, endDate: Date) {
    return TradeAnomalyDetectionService.detectAnomalies(mineralId, startDate, endDate)
  }

  private static detectPriceAnomalies(tradeData: any[]): Anomaly[] {
    const anomalies: Anomaly[] = []

    // Calculate price statistics
    const prices = tradeData.map((t) => t.unit_price).filter((p) => p > 0)
    if (prices.length < 3) return anomalies

    const mean = prices.reduce((sum, p) => sum + p, 0) / prices.length
    const variance = prices.reduce((sum, p) => sum + Math.pow(p - mean, 2), 0) / prices.length
    const stdDev = Math.sqrt(variance)

    // Detect outliers using Z-score > 3
    tradeData.forEach((trade) => {
      if (trade.unit_price > 0) {
        const zScore = (trade.unit_price - mean) / stdDev

        if (Math.abs(zScore) > 3) {
          anomalies.push({
            type: "price_spike",
            severity: Math.abs(zScore) > 5 ? "critical" : "high",
            description: `Price anomaly detected: ${trade.unit_price.toFixed(2)} (${zScore.toFixed(2)} std devs from mean)`,
            detected_at: new Date(),
            data_point: trade,
            expected_range: { min: mean - 3 * stdDev, max: mean + 3 * stdDev },
            actual_value: trade.unit_price,
            z_score: zScore,
            requires_investigation: Math.abs(zScore) > 5,
          })
        }
      }
    })

    return anomalies
  }

  private static detectVolumeAnomalies(tradeData: any[]): Anomaly[] {
    const anomalies: Anomaly[] = []

    // Calculate volume statistics
    const volumes = tradeData.map((t) => t.quantity).filter((v) => v > 0)
    if (volumes.length < 3) return anomalies

    const mean = volumes.reduce((sum, v) => sum + v, 0) / volumes.length
    const variance = volumes.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / volumes.length
    const stdDev = Math.sqrt(variance)

    // Detect sudden drops (more concerning than spikes)
    tradeData.forEach((trade) => {
      if (trade.quantity > 0) {
        const zScore = (trade.quantity - mean) / stdDev

        if (zScore < -3) {
          anomalies.push({
            type: "volume_drop",
            severity: zScore < -5 ? "critical" : "high",
            description: `Significant volume drop: ${trade.quantity.toFixed(2)} (${Math.abs(zScore).toFixed(2)} std devs below mean)`,
            detected_at: new Date(),
            data_point: trade,
            expected_range: { min: mean - 3 * stdDev, max: mean + 3 * stdDev },
            actual_value: trade.quantity,
            z_score: zScore,
            requires_investigation: zScore < -5,
          })
        }
      }
    })

    return anomalies
  }

  private static async detectNewSuppliers(tradeData: any[], mineralId: string, db: any): Promise<Anomaly[]> {
    const anomalies: Anomaly[] = []

    // Get historical suppliers (last 2 years)
    const twoYearsAgo = new Date()
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2)

    const historicalTrades = await db
      .collection("trade_data")
      .find({
        mineral_id: mineralId,
        date: { $lt: new Date(tradeData[0]?.date || new Date()) },
      })
      .toArray()

    const historicalSuppliers = new Set(historicalTrades.map((t: any) => t.partner_country))

    // Check for new suppliers in current data
    const currentSuppliers = new Set(tradeData.map((t) => t.partner_country))

    currentSuppliers.forEach((supplier) => {
      if (!historicalSuppliers.has(supplier)) {
        const supplierTrades = tradeData.filter((t) => t.partner_country === supplier)
        const totalValue = supplierTrades.reduce((sum, t) => sum + t.value_usd, 0)

        anomalies.push({
          type: "new_supplier",
          severity: totalValue > 10000000 ? "high" : "medium",
          description: `New supplier detected: ${supplier} (Total value: $${totalValue.toFixed(2)})`,
          detected_at: new Date(),
          data_point: supplierTrades[0],
          expected_range: { min: 0, max: 0 },
          actual_value: totalValue,
          z_score: 0,
          requires_investigation: totalValue > 10000000,
        })
      }
    })

    return anomalies
  }

  private static detectConcentrationAnomalies(tradeData: any[]): Anomaly[] {
    const anomalies: Anomaly[] = []

    // Calculate HHI for each month
    const monthlyData: Record<string, any[]> = {}
    tradeData.forEach((trade) => {
      const monthKey = trade.date.toISOString().slice(0, 7)
      if (!monthlyData[monthKey]) monthlyData[monthKey] = []
      monthlyData[monthKey].push(trade)
    })

    Object.entries(monthlyData).forEach(([month, trades]) => {
      const countryShares: Record<string, number> = {}
      const totalValue = trades.reduce((sum, t) => sum + t.value_usd, 0)

      trades.forEach((trade) => {
        if (!countryShares[trade.partner_country]) {
          countryShares[trade.partner_country] = 0
        }
        countryShares[trade.partner_country] += trade.value_usd
      })

      // Calculate HHI
      let hhi = 0
      Object.values(countryShares).forEach((value) => {
        const share = value / totalValue
        hhi += share * share
      })

      // Alert if HHI > 0.5 (high concentration)
      if (hhi > 0.5) {
        anomalies.push({
          type: "sudden_concentration",
          severity: hhi > 0.7 ? "critical" : "high",
          description: `High supply concentration detected in ${month}: HHI = ${hhi.toFixed(3)}`,
          detected_at: new Date(),
          data_point: { month, hhi, country_shares: countryShares },
          expected_range: { min: 0, max: 0.5 },
          actual_value: hhi,
          z_score: 0,
          requires_investigation: hhi > 0.7,
        })
      }
    })

    return anomalies
  }

  private static detectUnitInconsistencies(tradeData: any[]): Anomaly[] {
    const anomalies: Anomaly[] = []

    // Group by partner country
    const countryData: Record<string, any[]> = {}
    tradeData.forEach((trade) => {
      if (!countryData[trade.partner_country]) {
        countryData[trade.partner_country] = []
      }
      countryData[trade.partner_country].push(trade)
    })

    // Check for unit inconsistencies within same country
    Object.entries(countryData).forEach(([country, trades]) => {
      const units = new Set(trades.map((t) => t.unit))
      if (units.size > 1) {
        anomalies.push({
          type: "unit_inconsistency",
          severity: "medium",
          description: `Multiple units used for ${country}: ${Array.from(units).join(", ")}`,
          detected_at: new Date(),
          data_point: { country, units: Array.from(units) },
          expected_range: { min: 1, max: 1 },
          actual_value: units.size,
          z_score: 0,
          requires_investigation: true,
        })
      }
    })

    return anomalies
  }

  static async getRecentReports(mineralId: string, limit = 10): Promise<AnomalyReport[]> {
    const db = await getDb()
    return db
      .collection("anomaly_reports")
      .find({ mineral_id: mineralId })
      .sort({ created_at: -1 })
      .limit(limit)
      .toArray() as any
  }
}
