import { getDatabase } from "../mongodb"

// Feature 4: Adversarial Stress Testing Engine
export interface AdversarialScenario {
  mineral_id: string
  adversary_objective: "maximize_disruption" | "maximize_cost" | "maximize_dependency"
  attack_vector: {
    type: "supply_cut" | "price_manipulation" | "demand_spike" | "combined"
    targets: string[]
    magnitude: number
    duration_months: number
  }
  outcome: {
    supply_shortfall: number
    price_increase: number
    dependency_increase: number
    economic_impact_usd: number
    recovery_time_months: number
  }
  mitigation_strategies: Array<{
    strategy: string
    effectiveness: number
    cost_usd: number
    implementation_time_months: number
  }>
  created_at: Date
}

export class AdversarialTestingService {
  async generateAdversarialScenario(
    mineralId: string,
    objective: "maximize_disruption" | "maximize_cost" | "maximize_dependency",
  ): Promise<AdversarialScenario> {
    const db = await getDatabase()

    // Get current supply chain structure
    const supplierData = await db
      .collection("trade_data")
      .aggregate([
        {
          $match: { mineral_id: mineralId, trade_type: "import" },
        },
        {
          $group: {
            _id: "$partner_country",
            total_volume: { $sum: "$quantity" },
            total_value: { $sum: "$value_usd" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total_value: -1 } },
      ])
      .toArray()

    const totalVolume = supplierData.reduce((sum, s) => sum + s.total_volume, 0)
    const totalValue = supplierData.reduce((sum, s) => sum + s.total_value, 0)

    // Game-theoretic adversary selects optimal attack
    const attackVector = this.selectOptimalAttack(supplierData, objective, totalVolume, totalValue)

    // Simulate outcome
    const outcome = this.simulateAttackOutcome(attackVector, totalVolume, totalValue)

    // Generate mitigation strategies
    const mitigations = this.generateMitigations(attackVector, outcome)

    const scenario: AdversarialScenario = {
      mineral_id: mineralId,
      adversary_objective: objective,
      attack_vector: attackVector,
      outcome,
      mitigation_strategies: mitigations,
      created_at: new Date(),
    }

    await db.collection<AdversarialScenario>("adversarial_scenarios").insertOne(scenario)

    return scenario
  }

  private selectOptimalAttack(
    suppliers: any[],
    objective: string,
    totalVolume: number,
    totalValue: number,
  ): AdversarialScenario["attack_vector"] {
    // Minimax: adversary maximizes damage, defender minimizes

    let bestAttack: AdversarialScenario["attack_vector"] = {
      type: "supply_cut",
      targets: [],
      magnitude: 0,
      duration_months: 6,
    }
    let maxImpact = 0

    // Try single supplier attacks
    for (const supplier of suppliers) {
      const impact = this.calculateImpact([supplier._id], supplier.total_volume / totalVolume, objective)

      if (impact > maxImpact) {
        maxImpact = impact
        bestAttack = {
          type: "supply_cut",
          targets: [supplier._id],
          magnitude: (supplier.total_volume / totalVolume) * 100,
          duration_months: 6,
        }
      }
    }

    // Try top-2 combined attack
    if (suppliers.length >= 2) {
      const top2 = suppliers.slice(0, 2)
      const combinedVolume = top2.reduce((sum, s) => sum + s.total_volume, 0)
      const impact = this.calculateImpact(
        top2.map((s) => s._id),
        combinedVolume / totalVolume,
        objective,
      )

      if (impact > maxImpact) {
        maxImpact = impact
        bestAttack = {
          type: "combined",
          targets: top2.map((s) => s._id),
          magnitude: (combinedVolume / totalVolume) * 100,
          duration_months: 12,
        }
      }
    }

    return bestAttack
  }

  private calculateImpact(targets: string[], volumeShare: number, objective: string): number {
    switch (objective) {
      case "maximize_disruption":
        return volumeShare * 100 // More volume = more disruption
      case "maximize_cost":
        return volumeShare * 80 + 20 // Volume + scarcity premium
      case "maximize_dependency":
        return volumeShare * 70 + 30 // Long-term strategic impact
      default:
        return volumeShare * 100
    }
  }

  private simulateAttackOutcome(
    attack: AdversarialScenario["attack_vector"],
    totalVolume: number,
    totalValue: number,
  ): AdversarialScenario["outcome"] {
    const supplyShortfall = (attack.magnitude / 100) * totalVolume

    // Price elasticity of supply: -0.3 (inelastic for critical minerals)
    const priceIncrease = attack.magnitude / 0.3

    const dependencyIncrease = attack.magnitude * 0.8 // Remaining suppliers become more critical

    const economicImpact = (supplyShortfall / totalVolume) * totalValue * (1 + priceIncrease / 100)

    // Recovery time depends on attack type and magnitude
    const recoveryTime = Math.ceil(attack.duration_months * (1 + attack.magnitude / 200))

    return {
      supply_shortfall: supplyShortfall,
      price_increase: priceIncrease,
      dependency_increase: dependencyIncrease,
      economic_impact_usd: economicImpact,
      recovery_time_months: recoveryTime,
    }
  }

  private generateMitigations(
    attack: AdversarialScenario["attack_vector"],
    outcome: AdversarialScenario["outcome"],
  ): AdversarialScenario["mitigation_strategies"] {
    const strategies: AdversarialScenario["mitigation_strategies"] = []

    // Strategy 1: Strategic stockpile
    strategies.push({
      strategy: `Build strategic stockpile covering ${attack.duration_months} months of consumption`,
      effectiveness: Math.min(95, attack.magnitude * 1.2),
      cost_usd: outcome.economic_impact_usd * 0.15,
      implementation_time_months: 12,
    })

    // Strategy 2: Supplier diversification
    strategies.push({
      strategy: `Diversify to ${attack.targets.length + 3} new suppliers`,
      effectiveness: Math.min(85, attack.magnitude * 0.9),
      cost_usd: outcome.economic_impact_usd * 0.25,
      implementation_time_months: 18,
    })

    // Strategy 3: Domestic production
    strategies.push({
      strategy: "Develop domestic production capacity",
      effectiveness: Math.min(90, attack.magnitude * 1.1),
      cost_usd: outcome.economic_impact_usd * 0.5,
      implementation_time_months: 36,
    })

    // Strategy 4: Material substitution
    strategies.push({
      strategy: "Invest in alternative materials R&D",
      effectiveness: Math.min(70, attack.magnitude * 0.7),
      cost_usd: outcome.economic_impact_usd * 0.3,
      implementation_time_months: 24,
    })

    return strategies
  }

  async runStressTestSuite(mineralId: string): Promise<AdversarialScenario[]> {
    const objectives: Array<"maximize_disruption" | "maximize_cost" | "maximize_dependency"> = [
      "maximize_disruption",
      "maximize_cost",
      "maximize_dependency",
    ]

    const scenarios: AdversarialScenario[] = []

    for (const objective of objectives) {
      const scenario = await this.generateAdversarialScenario(mineralId, objective)
      scenarios.push(scenario)
    }

    return scenarios
  }

  static async runAdversarialTests(mineralId: string) {
    const svc = new AdversarialTestingService()
    return svc.runStressTestSuite(mineralId)
  }

  async runAdversarialTests(mineralId: string) {
    return (this as AdversarialTestingService).runStressTestSuite(mineralId)
  }
}
