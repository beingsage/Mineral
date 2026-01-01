import { getDb } from "../mongodb"

interface PolicyOption {
  id: string
  name: string
  description: string
  type: "tariff" | "quota" | "subsidy" | "stockpile" | "domestic_production" | "trade_agreement"
  parameters: Record<string, any>
}

interface SimulationResult {
  policy_id: string
  mineral_id: string
  baseline_scenario: {
    import_volume: number
    import_value: number
    dependency_ratio: number
    hhi: number
    avg_price: number
  }
  projected_scenario: {
    import_volume: number
    import_value: number
    dependency_ratio: number
    hhi: number
    avg_price: number
  }
  impacts: {
    import_volume_change_percent: number
    import_value_change_percent: number
    dependency_reduction_percent: number
    hhi_change: number
    price_impact_percent: number
    fiscal_cost: number
    implementation_complexity: "low" | "medium" | "high"
    time_to_impact_months: number
  }
  trade_offs: {
    economic_cost: number
    security_benefit: number
    political_feasibility: number
    net_benefit_score: number
  }
  recommendations: string[]
  simulated_at: Date
}

export class PolicySimulationService {
  static async simulatePolicy(mineralId: string, policy: PolicyOption): Promise<SimulationResult> {
    const db = await getDb()

    // Get baseline data
    const baseline = await this.getBaselineMetrics(mineralId, db)

    // Simulate policy impact based on type
    let projected: any
    let impacts: any

    switch (policy.type) {
      case "tariff":
        ;({ projected, impacts } = this.simulateTariff(baseline, policy.parameters))
        break
      case "quota":
        ;({ projected, impacts } = this.simulateQuota(baseline, policy.parameters))
        break
      case "subsidy":
        ;({ projected, impacts } = this.simulateSubsidy(baseline, policy.parameters))
        break
      case "stockpile":
        ;({ projected, impacts } = this.simulateStrategicStockpile(baseline, policy.parameters))
        break
      case "domestic_production":
        ;({ projected, impacts } = this.simulateDomesticProduction(baseline, policy.parameters))
        break
      case "trade_agreement":
        ;({ projected, impacts } = this.simulateTradeAgreement(baseline, policy.parameters))
        break
      default:
        throw new Error("Unknown policy type")
    }

    // Calculate trade-offs
    const tradeOffs = this.calculateTradeOffs(baseline, projected, impacts)

    // Generate recommendations
    const recommendations = this.generateRecommendations(impacts, tradeOffs)

    const result: SimulationResult = {
      policy_id: policy.id,
      mineral_id: mineralId,
      baseline_scenario: baseline,
      projected_scenario: projected,
      impacts,
      trade_offs: tradeOffs,
      recommendations,
      simulated_at: new Date(),
    }

    // Store simulation
    await db.collection("policy_simulations").insertOne(result)

    return result
  }

  private static async getBaselineMetrics(mineralId: string, db: any) {
    const trades = await db
      .collection("trade_data")
      .find({ mineral_id: mineralId })
      .sort({ date: -1 })
      .limit(12)
      .toArray()

    const totalVolume = trades.reduce((sum: number, t: any) => sum + t.quantity, 0)
    const totalValue = trades.reduce((sum: number, t: any) => sum + t.value_usd, 0)
    const avgPrice = totalValue / totalVolume

    // Calculate HHI
    const countryShares: Record<string, number> = {}
    trades.forEach((t: any) => {
      if (!countryShares[t.partner_country]) countryShares[t.partner_country] = 0
      countryShares[t.partner_country] += t.value_usd
    })

    let hhi = 0
    Object.values(countryShares).forEach((value) => {
      const share = value / totalValue
      hhi += share * share
    })

    // Get domestic production (if any)
    const domesticProduction = await db.collection("domestic_capacity").findOne({ mineral_id: mineralId })

    const domesticSupply = domesticProduction?.annual_production || 0
    const totalSupply = totalVolume + domesticSupply
    const dependencyRatio = totalVolume / totalSupply

    return {
      import_volume: totalVolume,
      import_value: totalValue,
      dependency_ratio: dependencyRatio,
      hhi,
      avg_price: avgPrice,
    }
  }

  private static simulateTariff(baseline: any, params: any) {
    const tariffRate = params.tariff_rate || 0.1 // 10% default

    // Tariffs increase price, reduce import volume
    const priceElasticity = -0.6 // Typical for commodities
    const priceImpact = tariffRate
    const volumeImpact = priceElasticity * tariffRate

    const projected = {
      import_volume: baseline.import_volume * (1 + volumeImpact),
      import_value: baseline.import_value * (1 + priceImpact) * (1 + volumeImpact),
      dependency_ratio: baseline.dependency_ratio * (1 + volumeImpact),
      hhi: baseline.hhi, // Tariff doesn't change concentration
      avg_price: baseline.avg_price * (1 + priceImpact),
    }

    const impacts = {
      import_volume_change_percent: volumeImpact * 100,
      import_value_change_percent: (projected.import_value / baseline.import_value - 1) * 100,
      dependency_reduction_percent: Math.abs(volumeImpact) * 100,
      hhi_change: 0,
      price_impact_percent: priceImpact * 100,
      fiscal_cost: baseline.import_value * tariffRate * -1, // Negative means revenue
      implementation_complexity: "low" as const,
      time_to_impact_months: 3,
    }

    return { projected, impacts }
  }

  private static simulateQuota(baseline: any, params: any) {
    const quotaReduction = params.quota_reduction || 0.2 // 20% reduction

    // Quota directly reduces volume, increases price
    const supplyElasticity = 0.8
    const priceImpact = quotaReduction / supplyElasticity

    const projected = {
      import_volume: baseline.import_volume * (1 - quotaReduction),
      import_value: baseline.import_value * (1 - quotaReduction) * (1 + priceImpact),
      dependency_ratio: baseline.dependency_ratio * (1 - quotaReduction),
      hhi: baseline.hhi * 1.05, // Quota may increase concentration
      avg_price: baseline.avg_price * (1 + priceImpact),
    }

    const impacts = {
      import_volume_change_percent: -quotaReduction * 100,
      import_value_change_percent: (projected.import_value / baseline.import_value - 1) * 100,
      dependency_reduction_percent: quotaReduction * 100,
      hhi_change: projected.hhi - baseline.hhi,
      price_impact_percent: priceImpact * 100,
      fiscal_cost: 0,
      implementation_complexity: "high" as const,
      time_to_impact_months: 6,
    }

    return { projected, impacts }
  }

  private static simulateSubsidy(baseline: any, params: any) {
    const subsidyAmount = params.subsidy_amount || baseline.import_value * 0.15
    const productionIncrease = params.production_increase || 0.25

    const projected = {
      import_volume: baseline.import_volume * (1 - productionIncrease * 0.5),
      import_value: baseline.import_value * (1 - productionIncrease * 0.4),
      dependency_ratio: baseline.dependency_ratio * (1 - productionIncrease),
      hhi: baseline.hhi * 0.9, // Domestic production reduces concentration
      avg_price: baseline.avg_price * 0.95, // Slight price reduction
    }

    const impacts = {
      import_volume_change_percent: (projected.import_volume / baseline.import_volume - 1) * 100,
      import_value_change_percent: (projected.import_value / baseline.import_value - 1) * 100,
      dependency_reduction_percent: productionIncrease * 100,
      hhi_change: projected.hhi - baseline.hhi,
      price_impact_percent: -5,
      fiscal_cost: subsidyAmount,
      implementation_complexity: "medium" as const,
      time_to_impact_months: 18,
    }

    return { projected, impacts }
  }

  private static simulateStrategicStockpile(baseline: any, params: any) {
    const stockpileSize = params.stockpile_months || 6
    const acquisitionCost = baseline.avg_price * baseline.import_volume * (stockpileSize / 12)

    // Stockpile reduces effective dependency in crisis
    const crisisResilience = Math.min(stockpileSize / 12, 0.5)

    const projected = {
      import_volume: baseline.import_volume * 1.02, // Slightly higher for stockpile
      import_value: baseline.import_value * 1.02,
      dependency_ratio: baseline.dependency_ratio * (1 - crisisResilience * 0.3),
      hhi: baseline.hhi,
      avg_price: baseline.avg_price,
    }

    const impacts = {
      import_volume_change_percent: 2,
      import_value_change_percent: 2,
      dependency_reduction_percent: crisisResilience * 30,
      hhi_change: 0,
      price_impact_percent: 0,
      fiscal_cost: acquisitionCost,
      implementation_complexity: "medium" as const,
      time_to_impact_months: 12,
    }

    return { projected, impacts }
  }

  private static simulateDomesticProduction(baseline: any, params: any) {
    const capacityIncrease = params.capacity_increase || 0.3
    const investmentRequired = params.investment || baseline.import_value * 2

    const projected = {
      import_volume: baseline.import_volume * (1 - capacityIncrease * 0.7),
      import_value: baseline.import_value * (1 - capacityIncrease * 0.6),
      dependency_ratio: baseline.dependency_ratio * (1 - capacityIncrease),
      hhi: baseline.hhi * 0.85, // Significant reduction in concentration
      avg_price: baseline.avg_price * 1.05, // Domestic may be slightly more expensive
    }

    const impacts = {
      import_volume_change_percent: (projected.import_volume / baseline.import_volume - 1) * 100,
      import_value_change_percent: (projected.import_value / baseline.import_value - 1) * 100,
      dependency_reduction_percent: capacityIncrease * 100,
      hhi_change: projected.hhi - baseline.hhi,
      price_impact_percent: 5,
      fiscal_cost: investmentRequired,
      implementation_complexity: "high" as const,
      time_to_impact_months: 36,
    }

    return { projected, impacts }
  }

  private static simulateTradeAgreement(baseline: any, params: any) {
    const diversificationEffect = params.diversification || 0.2

    const projected = {
      import_volume: baseline.import_volume,
      import_value: baseline.import_value * 0.98, // Slightly lower due to better terms
      dependency_ratio: baseline.dependency_ratio * 0.95,
      hhi: baseline.hhi * (1 - diversificationEffect),
      avg_price: baseline.avg_price * 0.98,
    }

    const impacts = {
      import_volume_change_percent: 0,
      import_value_change_percent: -2,
      dependency_reduction_percent: 5,
      hhi_change: projected.hhi - baseline.hhi,
      price_impact_percent: -2,
      fiscal_cost: 0,
      implementation_complexity: "high" as const,
      time_to_impact_months: 24,
    }

    return { projected, impacts }
  }

  private static calculateTradeOffs(baseline: any, projected: any, impacts: any) {
    // Economic cost (normalized 0-1, higher is worse)
    const economicCost = Math.abs(impacts.fiscal_cost) / (baseline.import_value * 2)

    // Security benefit (normalized 0-1, higher is better)
    const securityBenefit =
      (impacts.dependency_reduction_percent / 100) * 0.5 +
      (Math.abs(impacts.hhi_change) / baseline.hhi) * 0.3 +
      ((baseline.dependency_ratio - projected.dependency_ratio) / baseline.dependency_ratio) * 0.2

    // Political feasibility (inverse of complexity)
    const politicalFeasibility =
      {
        low: 0.9,
        medium: 0.6,
        high: 0.3,
      }[impacts.implementation_complexity] || 0.5

    // Net benefit score
    const netBenefitScore = securityBenefit * 10 - economicCost * 10 + politicalFeasibility * 5

    return {
      economic_cost: economicCost,
      security_benefit: securityBenefit,
      political_feasibility: politicalFeasibility,
      net_benefit_score: netBenefitScore,
    }
  }

  private static generateRecommendations(impacts: any, tradeOffs: any): string[] {
    const recommendations = []

    if (tradeOffs.net_benefit_score > 7) {
      recommendations.push("Strong recommendation: Policy shows high net benefit with acceptable costs")
    } else if (tradeOffs.net_benefit_score > 4) {
      recommendations.push("Moderate recommendation: Consider implementation with phased approach")
    } else {
      recommendations.push("Caution: Policy costs may outweigh benefits")
    }

    if (tradeOffs.security_benefit > 0.5) {
      recommendations.push("Significant security improvement expected")
    }

    if (tradeOffs.economic_cost > 0.5) {
      recommendations.push("High fiscal cost - ensure budget allocation")
    }

    if (impacts.price_impact_percent > 10) {
      recommendations.push("Significant price impact - prepare for consumer/industry response")
    }

    if (impacts.implementation_complexity === "high") {
      recommendations.push("Complex implementation - establish dedicated task force")
    }

    if (impacts.time_to_impact_months > 24) {
      recommendations.push("Long implementation timeline - start immediately if approved")
    }

    return recommendations
  }

  static async compareMultiplePolicies(mineralId: string, policies: PolicyOption[]): Promise<SimulationResult[]> {
    const results = []
    for (const policy of policies) {
      const result = await this.simulatePolicy(mineralId, policy)
      results.push(result)
    }

    // Sort by net benefit score
    results.sort((a, b) => b.trade_offs.net_benefit_score - a.trade_offs.net_benefit_score)

    return results
  }

  static async getSimulationHistory(mineralId: string): Promise<SimulationResult[]> {
    const db = await getDb()
    return db
      .collection("policy_simulations")
      .find({ mineral_id: mineralId })
      .sort({ simulated_at: -1 })
      .limit(20)
      .toArray() as any
  }
}
