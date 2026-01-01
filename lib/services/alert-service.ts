import { getDatabase } from "../mongodb"
import type { SupplyRisk } from "../types/mineral"

export interface Alert {
  _id?: string
  type: "price_spike" | "supply_disruption" | "dependency_change" | "forecast_deviation"
  severity: "low" | "medium" | "high" | "critical"
  mineral_id: string
  mineral_name: string
  message: string
  details: Record<string, any>
  timestamp: Date
  acknowledged: boolean
  acknowledged_at?: Date
  acknowledged_by?: string
}

export class AlertService {
  async createAlert(alert: Omit<Alert, "_id" | "timestamp" | "acknowledged">): Promise<Alert> {
    const db = await getDatabase()

    const newAlert: Alert = {
      ...alert,
      timestamp: new Date(),
      acknowledged: false,
    }

    await db.collection<Alert>("alerts").insertOne(newAlert)
    return newAlert
  }

  async checkPriceSpikes(mineralId: string, mineralName: string): Promise<void> {
    const db = await getDatabase()

    // Get recent price data
    const recentTrades = await db
      .collection("trade_data")
      .find({ mineral_id: mineralId, trade_type: "import" })
      .sort({ date: -1 })
      .limit(30)
      .toArray()

    if (recentTrades.length < 10) return

    const prices = recentTrades.map((t) => t.value_usd / t.quantity)
    const recentAvg = prices.slice(0, 5).reduce((sum, p) => sum + p, 0) / 5
    const historicalAvg = prices.slice(5).reduce((sum, p) => sum + p, 0) / (prices.length - 5)

    const percentageChange = ((recentAvg - historicalAvg) / historicalAvg) * 100

    if (percentageChange > 20) {
      await this.createAlert({
        type: "price_spike",
        severity: percentageChange > 50 ? "critical" : percentageChange > 35 ? "high" : "medium",
        mineral_id: mineralId,
        mineral_name: mineralName,
        message: `Significant price increase detected: ${percentageChange.toFixed(1)}% above historical average`,
        details: {
          recent_avg: recentAvg.toFixed(2),
          historical_avg: historicalAvg.toFixed(2),
          percentage_change: percentageChange.toFixed(1),
        },
      })
    }
  }

  async checkSupplyRisks(risk: SupplyRisk, mineralName: string): Promise<void> {
    // Check for critical dependency
    if (risk.import_dependency_ratio > 90 && risk.supplier_concentration_hhi > 2500) {
      await this.createAlert({
        type: "supply_disruption",
        severity: "critical",
        mineral_id: risk.mineral_id,
        mineral_name: mineralName,
        message: "Critical supply risk: High import dependency with concentrated supplier base",
        details: {
          dependency_ratio: risk.import_dependency_ratio.toFixed(1),
          hhi_index: risk.supplier_concentration_hhi.toFixed(0),
          top_supplier: risk.top_suppliers[0]?.country,
          top_supplier_share: risk.top_suppliers[0]?.share_percentage.toFixed(1),
        },
      })
    }

    // Check for high volatility
    if (risk.price_volatility_index > 30) {
      await this.createAlert({
        type: "price_spike",
        severity: risk.price_volatility_index > 50 ? "high" : "medium",
        mineral_id: risk.mineral_id,
        mineral_name: mineralName,
        message: `High price volatility detected: ${risk.price_volatility_index.toFixed(1)}% coefficient of variation`,
        details: {
          volatility_index: risk.price_volatility_index.toFixed(1),
          risk_level: risk.risk_level,
        },
      })
    }
  }

  async getActiveAlerts(limit = 20): Promise<Alert[]> {
    const db = await getDatabase()

    const alerts = await db
      .collection<Alert>("alerts")
      .find({ acknowledged: false })
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray()

    return alerts
  }

  async acknowledgeAlert(alertId: string, userId?: string): Promise<void> {
    const db = await getDatabase()

    await db.collection<Alert>("alerts").updateOne(
      { _id: alertId as any },
      {
        $set: {
          acknowledged: true,
          acknowledged_at: new Date(),
          acknowledged_by: userId,
        },
      },
    )
  }
}
