import { getDatabase } from "../mongodb"

// Feature 3: Strategic Stockpile Optimization Engine
export interface StockpileRecommendation {
  mineral_id: string
  optimal_stockpile_months: number
  optimal_stockpile_volume: number
  optimal_stockpile_value_usd: number
  holding_cost_per_year: number
  shortage_cost_per_incident: number
  expected_annual_savings: number
  confidence_level: number
  justification: string[]
  created_at: Date
}

export interface StockpilePolicy {
  mineral_id: string
  reorder_point: number
  reorder_quantity: number
  safety_stock: number
  review_period_months: number
  policy_type: "continuous_review" | "periodic_review" | "hybrid"
  parameters: {
    lead_time_months: number
    demand_variability: number
    supply_reliability: number
  }
  created_at: Date
}

export class StockpileOptimizationService {
  async optimizeStockpile(mineralId: string): Promise<StockpileRecommendation> {
    const db = await getDatabase()

    // Get historical demand statistics
    const demandStats = await this.calculateDemandStatistics(mineralId)

    // Get supply risk metrics
    const risk = await db.collection("supply_risks").findOne({ mineral_id: mineralId }, { sort: { date: -1 } })

    // Calculate costs
    const holdingCostPerUnit = await this.estimateHoldingCost(mineralId)
    const shortageCostPerUnit = await this.estimateShortageCost(mineralId)

    // Stochastic optimization using newsvendor model
    const optimalMonths = this.calculateOptimalStockpileMonths(
      demandStats,
      risk,
      holdingCostPerUnit,
      shortageCostPerUnit,
    )

    const optimalVolume = demandStats.monthly_avg * optimalMonths
    const optimalValue = optimalVolume * demandStats.avg_unit_price

    const holdingCostPerYear = optimalValue * holdingCostPerUnit
    const expectedShortages = this.calculateExpectedShortages(optimalMonths, risk)
    const shortageCostPerYear =
      expectedShortages * demandStats.monthly_avg * demandStats.avg_unit_price * shortageCostPerUnit

    // Calculate savings vs no stockpile
    const currentStockpileMonths = 1 // Assumed current
    const currentCost = this.calculateTotalCost(
      currentStockpileMonths,
      demandStats,
      holdingCostPerUnit,
      shortageCostPerUnit,
      risk,
    )
    const optimalCost = holdingCostPerYear + shortageCostPerYear
    const savings = currentCost - optimalCost

    const justification = this.generateJustification(optimalMonths, demandStats, risk, savings)

    const recommendation: StockpileRecommendation = {
      mineral_id: mineralId,
      optimal_stockpile_months: optimalMonths,
      optimal_stockpile_volume: optimalVolume,
      optimal_stockpile_value_usd: optimalValue,
      holding_cost_per_year: holdingCostPerYear,
      shortage_cost_per_incident: shortageCostPerYear,
      expected_annual_savings: savings,
      confidence_level: 0.85,
      justification,
      created_at: new Date(),
    }

    await db.collection<StockpileRecommendation>("stockpile_recommendations").insertOne(recommendation)

    return recommendation
  }

  private async calculateDemandStatistics(mineralId: string) {
    const db = await getDatabase()

    const data = await db
      .collection("trade_data")
      .find({
        mineral_id: mineralId,
        trade_type: "import",
      })
      .sort({ date: -1 })
      .limit(24)
      .toArray()

    const volumes = data.map((d) => d.quantity)
    const values = data.map((d) => d.value_usd)

    const monthly_avg = volumes.reduce((a, b) => a + b, 0) / volumes.length
    const monthly_std = Math.sqrt(volumes.reduce((sum, v) => sum + Math.pow(v - monthly_avg, 2), 0) / volumes.length)

    const avg_unit_price = values.reduce((a, b) => a + b, 0) / volumes.reduce((a, b) => a + b, 0)

    return {
      monthly_avg,
      monthly_std,
      coefficient_of_variation: monthly_std / monthly_avg,
      avg_unit_price,
    }
  }

  private async estimateHoldingCost(mineralId: string): Promise<number> {
    // Holding cost = storage + insurance + capital cost + depreciation
    // Typically 20-30% of inventory value per year
    return 0.25 / 12 // 25% annual = 2.08% monthly
  }

  private async estimateShortageCost(mineralId: string): Promise<number> {
    const db = await getDatabase()

    // Shortage cost = lost production + emergency procurement premium
    const risk = await db.collection("supply_risks").findOne({ mineral_id: mineralId }, { sort: { date: -1 } })

    // Higher criticality = higher shortage cost
    const baseCost = 2.0 // 200% of normal cost
    const riskMultiplier = risk && risk.risk_level === "critical" ? 1.5 : 1.0

    return baseCost * riskMultiplier
  }

  private calculateOptimalStockpileMonths(
    demandStats: any,
    risk: any,
    holdingCost: number,
    shortageCost: number,
  ): number {
    // Newsvendor model: optimal quantity balances holding vs shortage costs
    const criticalRatio = shortageCost / (shortageCost + holdingCost)

    // Use normal distribution to find optimal service level
    // Z-score for critical ratio
    const zScore = this.inverseNormalCDF(criticalRatio)

    // Safety stock in months = z * coefficient_of_variation
    const safetyMonths = zScore * demandStats.coefficient_of_variation

    // Base stock = lead time + safety stock
    const leadTimeMonths = risk && risk.risk_level === "critical" ? 3 : 2
    const optimalMonths = leadTimeMonths + safetyMonths

    // Cap at reasonable limits
    return Math.max(1, Math.min(optimalMonths, 12))
  }

  private inverseNormalCDF(p: number): number {
    // Approximation of inverse normal CDF
    if (p <= 0) return -6
    if (p >= 1) return 6

    const a = [2.30753, 0.27061, 0.99229, 0.04481]
    const t = Math.sqrt(-2 * Math.log(1 - p))
    const z = t - (a[0] + a[1] * t) / (1 + a[2] * t + a[3] * t * t)

    return p < 0.5 ? -z : z
  }

  private calculateExpectedShortages(stockpileMonths: number, risk: any): number {
    // Higher stockpile = fewer shortages
    const baseShortageRate = risk && risk.risk_level === "critical" ? 0.3 : 0.1
    const protectionFactor = Math.exp(-stockpileMonths / 6)

    return baseShortageRate * protectionFactor
  }

  private calculateTotalCost(
    months: number,
    demandStats: any,
    holdingCost: number,
    shortageCost: number,
    risk: any,
  ): number {
    const volume = demandStats.monthly_avg * months
    const value = volume * demandStats.avg_unit_price
    const annualHolding = value * holdingCost * 12

    const expectedShortages = this.calculateExpectedShortages(months, risk)
    const annualShortage = expectedShortages * demandStats.monthly_avg * demandStats.avg_unit_price * shortageCost * 12

    return annualHolding + annualShortage
  }

  private generateJustification(months: number, demandStats: any, risk: any, savings: number): string[] {
    const justifications: string[] = []

    justifications.push(
      `Based on historical demand variability (CV: ${(demandStats.coefficient_of_variation * 100).toFixed(1)}%), ` +
        `optimal stockpile is ${months.toFixed(1)} months of consumption`,
    )

    if (risk && risk.risk_level === "critical") {
      justifications.push("Critical risk level justifies higher safety stock to prevent supply disruptions")
    }

    if (risk && risk.supplier_concentration_hhi > 3000) {
      justifications.push(
        `High supplier concentration (HHI: ${risk.supplier_concentration_hhi}) increases need for buffer stock`,
      )
    }

    if (savings > 0) {
      justifications.push(`Expected annual savings of $${(savings / 1000000).toFixed(1)}M vs current policy`)
    }

    return justifications
  }

  async generateReorderPolicy(mineralId: string): Promise<StockpilePolicy> {
    const db = await getDatabase()

    const recommendation = await db
      .collection<StockpileRecommendation>("stockpile_recommendations")
      .findOne({ mineral_id: mineralId }, { sort: { created_at: -1 } })

    if (!recommendation) {
      throw new Error("No stockpile recommendation found. Run optimization first.")
    }

    const demandStats = await this.calculateDemandStatistics(mineralId)
    const risk = await db.collection("supply_risks").findOne({ mineral_id: mineralId }, { sort: { date: -1 } })

    const leadTimeMonths = risk && risk.risk_level === "critical" ? 3 : 2
    const safetyStock = demandStats.monthly_std * 2 // 2 standard deviations
    const reorderPoint = demandStats.monthly_avg * leadTimeMonths + safetyStock

    // Economic Order Quantity-based reorder quantity
    const annualDemand = demandStats.monthly_avg * 12
    const orderingCost = 10000 // Estimated fixed cost per order
    const holdingCostPerUnit = demandStats.avg_unit_price * 0.25

    const eoq = Math.sqrt((2 * annualDemand * orderingCost) / holdingCostPerUnit)

    const policy: StockpilePolicy = {
      mineral_id: mineralId,
      reorder_point: reorderPoint,
      reorder_quantity: eoq,
      safety_stock: safetyStock,
      review_period_months: 1,
      policy_type: risk && risk.risk_level === "critical" ? "continuous_review" : "periodic_review",
      parameters: {
        lead_time_months: leadTimeMonths,
        demand_variability: demandStats.coefficient_of_variation,
        supply_reliability: risk ? 1 - risk.supply_shock_sensitivity / 100 : 0.9,
      },
      created_at: new Date(),
    }

    await db.collection<StockpilePolicy>("stockpile_policies").insertOne(policy)

    return policy
  }
}
