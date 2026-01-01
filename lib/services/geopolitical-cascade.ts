import { getDatabase } from "../mongodb"
import type { GeopoliticalCascade, CascadeNode } from "../types/advanced-ministry"

export class GeopoliticalCascadeService {
  async analyzeGeopoliticalCascade(
    triggerCountry: string,
    eventType: string,
    severity: number,
    affectedMinerals: string[],
  ): Promise<GeopoliticalCascade> {
    const db = await getDatabase()

    // Step 1: Fetch trade dependencies
    const tradeData = await db
      .collection("trade_data")
      .find({
        mineral_id: { $in: affectedMinerals },
        partner_country: triggerCountry,
      })
      .toArray()

    // Step 2: Calculate cascade nodes through supply chain
    const cascadeNodes: CascadeNode[] = []

    for (const mineral of affectedMinerals) {
      // Get supply chain depth
      const supplyChain = await db.collection<any>("supply_chain_nodes").find({ mineral_id: mineral }).toArray()

      // Direct impact - level 0
      const directTrades = tradeData.filter((t) => t.mineral_id === mineral)
      const directSupplyLoss = (directTrades.reduce((sum, t) => sum + t.quantity, 0) / 100) * severity

      cascadeNodes.push({
        mineral_id: mineral,
        level: 0,
        impact_type: "supply",
        impact_magnitude: severity,
        affected_industries: await this.getAffectedIndustries(mineral),
        buffer_capacity: await this.calculateBufferCapacity(mineral),
        vulnerability_score: await this.calculateVulnerabilityScore(mineral, triggerCountry),
        mitigation_options: await this.generateMitigationOptions(mineral),
      })

      // Indirect impacts through downstream minerals
      const downstreamMineral = await db.collection("minerals").findOne({ name: this.getDownstreamMineral(mineral) })

      if (downstreamMineral) {
        cascadeNodes.push({
          mineral_id: downstreamMineral._id,
          level: 1,
          impact_type: "demand",
          impact_magnitude: severity * 0.6, // 60% propagation
          affected_industries: await this.getAffectedIndustries(downstreamMineral._id),
          buffer_capacity: await this.calculateBufferCapacity(downstreamMineral._id),
          vulnerability_score: await this.calculateVulnerabilityScore(downstreamMineral._id, triggerCountry),
          mitigation_options: await this.generateMitigationOptions(downstreamMineral._id),
        })
      }
    }

    // Step 3: Calculate total cascade impact
    const totalImpactScore = cascadeNodes.reduce((sum, node) => sum + node.impact_magnitude, 0) / cascadeNodes.length
    const economicLoss = await this.estimateEconomicLoss(cascadeNodes, affectedMinerals)

    const cascade: GeopoliticalCascade = {
      trigger_event: {
        country: triggerCountry,
        event_type: eventType as any,
        severity,
        affected_minerals: affectedMinerals,
        timestamp: new Date(),
      },
      cascade_nodes: cascadeNodes,
      total_impact_score: totalImpactScore,
      affected_minerals_count: affectedMinerals.length,
      supply_chain_depth: Math.max(...cascadeNodes.map((n) => n.level)),
      estimated_economic_loss_usd: economicLoss,
      policy_recommendations: await this.generatePolicyRecommendations(cascadeNodes),
      created_at: new Date(),
      updated_at: new Date(),
    }

    // Save to database
    await db.collection("geopolitical_cascades").insertOne(cascade)

    return cascade
  }

  private getDownstreamMineral(mineral: string): string {
    const downstream: Record<string, string> = {
      lithium: "lithium_batteries",
      cobalt: "alloys",
      nickel: "stainless_steel",
      copper: "conductors",
      rare_earth: "magnets",
    }
    return downstream[mineral] || mineral
  }

  private async getAffectedIndustries(mineralId: string): Promise<string[]> {
    const db = await getDatabase()
    const mineral = await db.collection("minerals").findOne({ _id: mineralId })
    return mineral?.applications || []
  }

  private async calculateBufferCapacity(mineralId: string): Promise<number> {
    const db = await getDatabase()

    // Average monthly demand
    const trades = await db
      .collection("trade_data")
      .find({ mineral_id: mineralId, trade_type: "import" })
      .sort({ date: -1 })
      .limit(12)
      .toArray()

    if (trades.length === 0) return 0
    const avgMonthlyDemand = trades.reduce((sum, t) => sum + t.quantity, 0) / 12

    // Get reserve data (assuming from strategic reserves or inventories)
    const reserves = await db.collection("strategic_reserves").findOne({ mineral_id: mineralId })
    return reserves ? reserves.quantity / avgMonthlyDemand : 0
  }

  private async calculateVulnerabilityScore(mineralId: string, country: string): Promise<number> {
    const db = await getDatabase()

    // Get supply concentration
    const trades = await db.collection("trade_data").find({ mineral_id: mineralId, trade_type: "import" }).toArray()

    if (trades.length === 0) return 0

    const total = trades.reduce((sum, t) => sum + t.quantity, 0)
    const countryShare =
      trades.filter((t) => t.partner_country === country).reduce((sum, t) => sum + t.quantity, 0) / total

    // HHI for concentration
    const countrySupplies = trades.reduce(
      (acc, t) => {
        acc[t.partner_country] = (acc[t.partner_country] || 0) + t.quantity
        return acc
      },
      {} as Record<string, number>,
    )

    const hhi = Object.values(countrySupplies).reduce((sum, qty) => {
      const share = qty / total
      return sum + share * share
    }, 0)

    // Vulnerability = HHI (concentration) + country share
    return Math.min(100, hhi * 100 + countryShare * 50)
  }

  private async generateMitigationOptions(mineralId: string): Promise<string[]> {
    return [
      "Diversify supplier base through trade agreements",
      "Increase domestic extraction capacity",
      "Build strategic reserves",
      "Develop recycling infrastructure",
      "Invest in alternative materials R&D",
      "Establish emergency supply protocols",
    ]
  }

  private async estimateEconomicLoss(nodes: CascadeNode[], affectedMinerals: string[]): Promise<number> {
    const db = await getDatabase()
    let totalLoss = 0

    for (const mineral of affectedMinerals) {
      const mineralData = await db.collection("trade_data").findOne({ mineral_id: mineral })
      if (mineralData) {
        const node = nodes.find((n) => n.mineral_id === mineral)
        if (node) {
          totalLoss += (mineralData.value_usd * node.impact_magnitude) / 100
        }
      }
    }

    return totalLoss
  }

  private async generatePolicyRecommendations(nodes: CascadeNode[]): Promise<string[]> {
    return [
      "Activate emergency supply protocols",
      "Increase critical mineral reserves by 20-30%",
      "Accelerate domestic mining projects",
      "Diversify supplier portfolio across 3+ countries",
      "Invest in recycling and circular economy",
      "Support alternative material development",
      "Strengthen trade agreements with allies",
    ]
  }
}
