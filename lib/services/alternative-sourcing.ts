import { getDb } from "../mongodb"
import { ObjectId } from "mongodb"

interface AlternativeSource {
  country: string
  viability_score: number // 0-1
  economic_cost_multiplier: number
  political_risk_score: number
  time_to_operationalize_months: number
  current_capacity_percent: number
  potential_capacity_percent: number
  barriers: string[]
  opportunities: string[]
}

interface SourcingStrategy {
  mineral_id: string
  current_primary_sources: string[]
  alternatives: AlternativeSource[]
  diversification_recommendations: {
    target_hhi: number
    suggested_mix: { country: string; target_share: number }[]
    estimated_cost_increase_percent: number
    risk_reduction_percent: number
  }
  created_at: Date
}

export class AlternativeSourcingService {
  static async analyzeAlternativeSources(
    mineralId: string,
    currentSuppliers: { country: string; share: number }[],
  ): Promise<SourcingStrategy> {
    const db = await getDb()

    // Get mineral details
    const mineral = await db.collection("minerals").findOne({ _id: new ObjectId(mineralId) })
    if (!mineral) throw new Error("Mineral not found")

    // Get global production data
    const allTrades = await db.collection("trade_data").find({ mineral_id: mineralId }).toArray()

    // Identify potential alternative sources
    const countriesWithProduction = new Set(allTrades.map((t) => t.partner_country))
    const currentSupplierSet = new Set(currentSuppliers.map((s) => s.country))

    const alternatives: AlternativeSource[] = []

    for (const country of countriesWithProduction) {
      if (currentSupplierSet.has(country)) continue

      // Calculate production capacity
      const countryTrades = allTrades.filter((t) => t.partner_country === country)
      const totalExports = countryTrades.reduce((sum, t) => sum + t.value_usd, 0)
      const avgPrice = countryTrades.reduce((sum, t) => sum + (t.unit_price || 0), 0) / countryTrades.length

      // Calculate viability factors
      const productionCapacity = totalExports / (avgPrice || 1)
      const hasRecentTrade = countryTrades.some((t) => new Date(t.date).getFullYear() >= new Date().getFullYear() - 1)

      // Political risk scoring (simplified - could integrate with external APIs)
      const politicalRisk = this.calculatePoliticalRisk(country)

      // Economic cost multiplier based on logistics
      const costMultiplier = this.calculateCostMultiplier(country, mineral.name)

      // Time to operationalize based on existing trade relationships
      const timeToOp = hasRecentTrade ? 6 : 18

      const viabilityScore = this.calculateViabilityScore(
        productionCapacity,
        politicalRisk,
        costMultiplier,
        hasRecentTrade,
      )

      if (viabilityScore > 0.3) {
        alternatives.push({
          country,
          viability_score: viabilityScore,
          economic_cost_multiplier: costMultiplier,
          political_risk_score: politicalRisk,
          time_to_operationalize_months: timeToOp,
          current_capacity_percent: 0,
          potential_capacity_percent: Math.min((productionCapacity / 1000000) * 100, 50),
          barriers: this.identifyBarriers(country, hasRecentTrade, politicalRisk),
          opportunities: this.identifyOpportunities(country, productionCapacity, politicalRisk),
        })
      }
    }

    // Sort by viability
    alternatives.sort((a, b) => b.viability_score - a.viability_score)

    // Generate diversification recommendations
    const diversificationRec = this.generateDiversificationStrategy(currentSuppliers, alternatives)

    const strategy: SourcingStrategy = {
      mineral_id: mineralId,
      current_primary_sources: currentSuppliers.map((s) => s.country),
      alternatives: alternatives.slice(0, 10), // Top 10 alternatives
      diversification_recommendations: diversificationRec,
      created_at: new Date(),
    }

    // Store in database
    await db.collection("sourcing_strategies").insertOne(strategy)

    return strategy
  }

  /** Instance wrapper to support instance-level calls */
  async analyzeAlternativeSources(mineralId: string, currentSuppliers: { country: string; share: number }[]) {
    return AlternativeSourcingService.analyzeAlternativeSources(mineralId, currentSuppliers)
  }

  private static calculatePoliticalRisk(country: string): number {
    // Simplified political risk calculation
    // In production, integrate with World Bank Governance Indicators or similar
    const highRiskCountries = ["North Korea", "Syria", "Venezuela", "Afghanistan"]
    const mediumRiskCountries = ["Russia", "Myanmar", "Zimbabwe", "Belarus"]

    if (highRiskCountries.includes(country)) return 0.8
    if (mediumRiskCountries.includes(country)) return 0.5
    return 0.2
  }

  private static calculateCostMultiplier(country: string, mineralName: string): number {
    // Distance-based cost multiplier (simplified)
    const distanceFactors: Record<string, number> = {
      China: 1.2,
      Australia: 1.5,
      Chile: 2.0,
      "South Africa": 1.8,
      Canada: 1.7,
      USA: 1.6,
      Brazil: 1.9,
      Indonesia: 1.3,
      Kazakhstan: 1.4,
      Russia: 1.3,
    }
    return distanceFactors[country] || 1.5
  }

  private static calculateViabilityScore(
    capacity: number,
    politicalRisk: number,
    costMultiplier: number,
    hasRecentTrade: boolean,
  ): number {
    const capacityScore = Math.min(capacity / 10000000, 1) * 0.4
    const riskScore = (1 - politicalRisk) * 0.3
    const costScore = (1 / costMultiplier) * 0.2
    const tradeScore = hasRecentTrade ? 0.1 : 0

    return capacityScore + riskScore + costScore + tradeScore
  }

  private static identifyBarriers(country: string, hasRecentTrade: boolean, politicalRisk: number): string[] {
    const barriers = []
    if (!hasRecentTrade) barriers.push("No recent trade relationship")
    if (politicalRisk > 0.6) barriers.push("High political risk")
    barriers.push("Requires new trade agreements")
    barriers.push("Quality certification needed")
    return barriers
  }

  private static identifyOpportunities(country: string, capacity: number, politicalRisk: number): string[] {
    const opportunities = []
    if (capacity > 5000000) opportunities.push("Large production capacity")
    if (politicalRisk < 0.3) opportunities.push("Stable political environment")
    opportunities.push("Potential for long-term partnership")
    return opportunities
  }

  private static generateDiversificationStrategy(
    currentSuppliers: { country: string; share: number }[],
    alternatives: AlternativeSource[],
  ) {
    // Calculate current HHI
    const currentHHI = currentSuppliers.reduce((sum, s) => sum + s.share * s.share, 0)

    // Target HHI for better diversification
    const targetHHI = Math.max(currentHHI * 0.7, 0.15)

    // Create suggested mix
    const topAlternatives = alternatives.slice(0, 3)
    const totalViability = topAlternatives.reduce((sum, a) => sum + a.viability_score, 0)

    const suggestedMix = [
      ...currentSuppliers.map((s) => ({ country: s.country, target_share: s.share * 0.7 })),
      ...topAlternatives.map((a) => ({
        country: a.country,
        target_share: (a.viability_score / totalViability) * 0.3,
      })),
    ]

    // Calculate cost increase
    const avgCostIncrease =
      (topAlternatives.reduce((sum, a) => sum + (a.economic_cost_multiplier - 1), 0) / topAlternatives.length) * 30

    // Calculate risk reduction
    const riskReduction = ((currentHHI - targetHHI) / currentHHI) * 100

    return {
      target_hhi: targetHHI,
      suggested_mix: suggestedMix,
      estimated_cost_increase_percent: avgCostIncrease,
      risk_reduction_percent: riskReduction,
    }
  }

  static async getStrategyHistory(mineralId: string): Promise<SourcingStrategy[]> {
    const db = await getDb()
    return db
      .collection("sourcing_strategies")
      .find({ mineral_id: mineralId })
      .sort({ created_at: -1 })
      .limit(10)
      .toArray() as any
  }
}
