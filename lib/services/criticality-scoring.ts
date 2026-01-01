import { getDatabase } from "../mongodb"

// Feature 5: Mineral Criticality Scoring Model (Dynamic)
export interface CriticalityScore {
  mineral_id: string
  date: Date
  overall_score: number
  dimensions: {
    supply_risk: number
    economic_importance: number
    substitutability: number
    geopolitical_risk: number
    environmental_impact: number
  }
  weights: {
    supply_risk: number
    economic_importance: number
    substitutability: number
    geopolitical_risk: number
    environmental_impact: number
  }
  method: "ahp" | "topsis" | "weighted_entropy"
  rank: number
  category: "critical" | "strategic" | "important" | "monitored"
  created_at: Date
}

export class CriticalityScoringService {
  async calculateAHPScore(mineralId: string): Promise<CriticalityScore> {
    const db = await getDatabase()

    // Calculate dimension scores
    const dimensions = await this.calculateDimensions(mineralId)

    // AHP pairwise comparison matrix for weights
    const weights = this.calculateAHPWeights()

    // Calculate overall score
    const overallScore =
      dimensions.supply_risk * weights.supply_risk +
      dimensions.economic_importance * weights.economic_importance +
      dimensions.substitutability * weights.substitutability +
      dimensions.geopolitical_risk * weights.geopolitical_risk +
      dimensions.environmental_impact * weights.environmental_impact

    // Determine category
    let category: CriticalityScore["category"] = "monitored"
    if (overallScore >= 75) category = "critical"
    else if (overallScore >= 60) category = "strategic"
    else if (overallScore >= 45) category = "important"

    const score: CriticalityScore = {
      mineral_id: mineralId,
      date: new Date(),
      overall_score: overallScore,
      dimensions,
      weights,
      method: "ahp",
      rank: 0, // Will be updated when comparing all minerals
      category,
      created_at: new Date(),
    }

    await db.collection<CriticalityScore>("criticality_scores").insertOne(score)

    return score
  }

  static async calculateCriticalityScore(mineralId: string) {
    const svc = new CriticalityScoringService()
    return svc.calculateAHPScore(mineralId)
  }

  static async getScoreHistory(mineralId: string) {
    const db = await getDatabase()
    return db
      .collection<CriticalityScore>("criticality_scores")
      .find({ mineral_id: mineralId })
      .sort({ date: -1 })
      .limit(10)
      .toArray()
  }

  async calculateCriticalityScore(mineralId: string) {
    return CriticalityScoringService.calculateCriticalityScore(mineralId)
  }

  async getScoreHistory(mineralId: string) {
    return CriticalityScoringService.getScoreHistory(mineralId)
  }

  private async calculateDimensions(mineralId: string) {
    const db = await getDatabase()

    // 1. Supply Risk (import dependency + concentration)
    const endDate = new Date()
    const startDate = new Date()
    startDate.setFullYear(startDate.getFullYear() - 1)

    const supplyRisk = await db.collection("supply_risks").findOne({ mineral_id: mineralId }, { sort: { date: -1 } })

    const supplyRiskScore = supplyRisk
      ? supplyRisk.import_dependency_ratio * 0.6 + supplyRisk.supplier_concentration_hhi * 0.4
      : 50

    // 2. Economic Importance (total trade value + growth)
    const tradeValue = await db
      .collection("trade_data")
      .aggregate([
        {
          $match: {
            mineral_id: mineralId,
            date: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: null,
            total_value: { $sum: "$value_usd" },
          },
        },
      ])
      .toArray()

    // Normalize to 0-100 scale (assuming $1B = 50 score, $10B = 100)
    const valueScore = Math.min(100, ((tradeValue[0]?.total_value || 0) / 10000000) * 5)

    // 3. Substitutability (from elasticity matrix if available)
    const elasticity = await db
      .collection("elasticity_matrices")
      .findOne({ mineral_id: mineralId }, { sort: { created_at: -1 } })

    const substitutabilityScore = elasticity ? (1 - elasticity.total_flexibility_score) * 100 : 70 // Default: assume moderate substitutability

    // 4. Geopolitical Risk (supplier country risk index)
    const geopoliticalScore = await this.calculateGeopoliticalRisk(mineralId)

    // 5. Environmental Impact (placeholder - would integrate with ESG data)
    const environmentalScore = 50 // Default: moderate impact

    return {
      supply_risk: supplyRiskScore,
      economic_importance: valueScore,
      substitutability: substitutabilityScore,
      geopolitical_risk: geopoliticalScore,
      environmental_impact: environmentalScore,
    }
  }

  private calculateAHPWeights(): CriticalityScore["weights"] {
    // AHP pairwise comparison matrix
    // Eigenvector method to derive weights

    // For critical minerals, supply risk and substitutability are most important
    return {
      supply_risk: 0.35,
      economic_importance: 0.25,
      substitutability: 0.25,
      geopolitical_risk: 0.1,
      environmental_impact: 0.05,
    }
  }

  private async calculateGeopoliticalRisk(mineralId: string): Promise<number> {
    const db = await getDatabase()

    // Get top suppliers
    const suppliers = await db
      .collection("trade_data")
      .aggregate([
        {
          $match: { mineral_id: mineralId, trade_type: "import" },
        },
        {
          $group: {
            _id: "$partner_country",
            share: { $sum: "$value_usd" },
          },
        },
      ])
      .toArray()

    const totalValue = suppliers.reduce((sum, s) => sum + s.share, 0)

    // Country risk scores (simplified - would integrate with real geopolitical indices)
    const countryRisks: Record<string, number> = {
      China: 80,
      Russia: 75,
      "South Africa": 60,
      Chile: 40,
      Australia: 20,
      Canada: 15,
      USA: 10,
    }

    // Weighted average of country risks
    let weightedRisk = 0
    for (const supplier of suppliers) {
      const share = supplier.share / totalValue
      const risk = countryRisks[supplier._id] || 50
      weightedRisk += share * risk
    }

    return weightedRisk
  }

  async calculateTOPSISScore(mineralId: string): Promise<CriticalityScore> {
    const dimensions = await this.calculateDimensions(mineralId)

    // Ideal and anti-ideal solutions
    const ideal = {
      supply_risk: 100,
      economic_importance: 100,
      substitutability: 100,
      geopolitical_risk: 100,
      environmental_impact: 0, // Lower is better
    }

    const antiIdeal = {
      supply_risk: 0,
      economic_importance: 0,
      substitutability: 0,
      geopolitical_risk: 0,
      environmental_impact: 100,
    }

    const weights = this.calculateAHPWeights()

    // Calculate distances to ideal and anti-ideal
    let distanceIdeal = 0
    let distanceAntiIdeal = 0

    for (const [key, value] of Object.entries(dimensions)) {
      const weight = weights[key as keyof typeof weights]
      distanceIdeal += weight * Math.pow(value - ideal[key as keyof typeof ideal], 2)
      distanceAntiIdeal += weight * Math.pow(value - antiIdeal[key as keyof typeof antiIdeal], 2)
    }

    distanceIdeal = Math.sqrt(distanceIdeal)
    distanceAntiIdeal = Math.sqrt(distanceAntiIdeal)

    // TOPSIS score
    const overallScore = (distanceAntiIdeal / (distanceIdeal + distanceAntiIdeal)) * 100

    let category: CriticalityScore["category"] = "monitored"
    if (overallScore >= 75) category = "critical"
    else if (overallScore >= 60) category = "strategic"
    else if (overallScore >= 45) category = "important"

    const db = await getDatabase()
    const score: CriticalityScore = {
      mineral_id: mineralId,
      date: new Date(),
      overall_score: overallScore,
      dimensions,
      weights,
      method: "topsis",
      rank: 0,
      category,
      created_at: new Date(),
    }

    await db.collection<CriticalityScore>("criticality_scores").insertOne(score)

    return score
  }

  async updateGlobalRankings(): Promise<void> {
    const db = await getDatabase()

    // Get latest scores for all minerals
    const latestScores = await db
      .collection<CriticalityScore>("criticality_scores")
      .aggregate([
        { $sort: { created_at: -1 } },
        {
          $group: {
            _id: "$mineral_id",
            latest: { $first: "$$ROOT" },
          },
        },
      ])
      .toArray()

    // Sort by overall score
    const sorted = latestScores.map((s) => s.latest).sort((a, b) => b.overall_score - a.overall_score)

    // Update ranks
    for (let i = 0; i < sorted.length; i++) {
      await db
        .collection<CriticalityScore>("criticality_scores")
        .updateOne({ _id: sorted[i]._id }, { $set: { rank: i + 1 } })
    }
  }
}
