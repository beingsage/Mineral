import { getDatabase } from "../mongodb"
import type { StrategicReserveOptimization, ReserveScenario } from "../types/advanced-ministry"

export class StrategicReserveOptimizationService {
  async optimizeReserveStrategy(mineralId: string): Promise<StrategicReserveOptimization> {
    const db = await getDatabase()

    // Step 1: Get current reserve state
    const currentReserve = await db.collection("strategic_reserves").findOne({ mineral_id: mineralId })
    const currentReserveMonths = currentReserve
      ? await this.calculateReserveMonths(mineralId, currentReserve.quantity)
      : 0

    // Step 2: Get demand patterns
    const avgMonthlyDemand = await this.calculateAverageMonthlyDemand(mineralId)
    const volatilityIndex = await this.getVolatilityIndex(mineralId)

    // Step 3: Run scenario analysis
    const scenarios = await this.runReserveScenarios(mineralId, avgMonthlyDemand)

    // Step 4: Optimize reserve level using multi-objective optimization
    const optimalMonths = this.optimizeReserveLevel(volatilityIndex, scenarios)

    // Step 5: Calculate costs
    const costAnalysis = await this.calculateCostBenefitAnalysis(
      mineralId,
      optimalMonths,
      currentReserveMonths,
      avgMonthlyDemand,
    )

    const optimization: StrategicReserveOptimization = {
      mineral_id: mineralId,
      current_reserve_months: currentReserveMonths,
      optimal_reserve_months: optimalMonths,
      reserve_utilization_rate: currentReserveMonths / optimalMonths,
      rebalancing_recommendation: {
        target_quantity: optimalMonths * avgMonthlyDemand,
        target_cost_usd: optimalMonths * avgMonthlyDemand * (await this.getCurrentPrice(mineralId)),
        priority: this.calculatePriority(volatilityIndex),
        timeline_months: Math.ceil((optimalMonths - currentReserveMonths) / 2), // Over 6 months
      },
      scenario_analysis: scenarios,
      cost_benefit_analysis: costAnalysis,
      created_at: new Date(),
      updated_at: new Date(),
    }

    // Save to database
    await db.collection("strategic_reserve_optimizations").insertOne(optimization)

    return optimization
  }

  private async calculateReserveMonths(mineralId: string, quantity: number): Promise<number> {
    const avgMonthlyDemand = await this.calculateAverageMonthlyDemand(mineralId)
    return avgMonthlyDemand > 0 ? quantity / avgMonthlyDemand : 0
  }

  private async calculateAverageMonthlyDemand(mineralId: string): Promise<number> {
    const db = await getDatabase()

    const trades = await db
      .collection("trade_data")
      .find({ mineral_id: mineralId, trade_type: "import" })
      .sort({ date: -1 })
      .limit(24) // 2 years
      .toArray()

    if (trades.length === 0) return 0
    return trades.reduce((sum, t) => sum + t.quantity, 0) / 24
  }

  private async getVolatilityIndex(mineralId: string): Promise<number> {
    const db = await getDatabase()

    const riskData = await db.collection("supply_risks").findOne({ mineral_id: mineralId }, { sort: { date: -1 } })

    return riskData?.price_volatility_index || 0.5
  }

  private async runReserveScenarios(mineralId: string, avgDemand: number): Promise<ReserveScenario[]> {
    const scenarios: ReserveScenario[] = [
      {
        name: "Low Risk",
        geopolitical_risk_level: 20,
        supply_disruption_months: 1,
        required_reserve_months: 3,
        estimated_cost: 3 * avgDemand * 100, // Assuming $100 per unit
        confidence_level: 0.95,
      },
      {
        name: "Medium Risk",
        geopolitical_risk_level: 50,
        supply_disruption_months: 3,
        required_reserve_months: 6,
        estimated_cost: 6 * avgDemand * 100,
        confidence_level: 0.85,
      },
      {
        name: "High Risk",
        geopolitical_risk_level: 75,
        supply_disruption_months: 6,
        required_reserve_months: 12,
        estimated_cost: 12 * avgDemand * 100,
        confidence_level: 0.7,
      },
      {
        name: "Critical Risk",
        geopolitical_risk_level: 95,
        supply_disruption_months: 12,
        required_reserve_months: 18,
        estimated_cost: 18 * avgDemand * 100,
        confidence_level: 0.5,
      },
    ]

    return scenarios
  }

  private optimizeReserveLevel(volatilityIndex: number, scenarios: ReserveScenario[]): number {
    // Use volatility and scenario analysis to optimize
    if (volatilityIndex > 0.7) {
      return scenarios[3].required_reserve_months // Critical
    } else if (volatilityIndex > 0.5) {
      return scenarios[2].required_reserve_months // High
    } else if (volatilityIndex > 0.3) {
      return scenarios[1].required_reserve_months // Medium
    }
    return scenarios[0].required_reserve_months // Low
  }

  private async calculateCostBenefitAnalysis(
    mineralId: string,
    optimalMonths: number,
    currentMonths: number,
    avgDemand: number,
  ): Promise<any> {
    const unitPrice = await this.getCurrentPrice(mineralId)

    return {
      maintenance_cost_annual_usd: optimalMonths * avgDemand * unitPrice * 0.02, // 2% annual maintenance
      opportunity_cost_usd: optimalMonths * avgDemand * unitPrice * 0.05, // 5% opportunity cost
      value_at_risk_usd: optimalMonths * avgDemand * unitPrice * 0.15, // Potential loss from disruption
      insurance_equivalent_value: optimalMonths * avgDemand * unitPrice * 0.25, // Insurance premium equivalent
    }
  }

  private async getCurrentPrice(mineralId: string): Promise<number> {
    const db = await getDatabase()

    const trades = await db.collection("trade_data").findOne({ mineral_id: mineralId }, { sort: { date: -1 } })

    return trades ? trades.value_usd / trades.quantity : 100
  }

  private calculatePriority(volatilityIndex: number): "critical" | "high" | "medium" | "low" {
    if (volatilityIndex > 0.75) return "critical"
    if (volatilityIndex > 0.5) return "high"
    if (volatilityIndex > 0.25) return "medium"
    return "low"
  }
}
