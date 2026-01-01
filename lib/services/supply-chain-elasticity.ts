import { getDatabase } from "../mongodb"
import type { TradeData } from "../types/mineral"

// Feature 3: Supply Chain Elasticity Modeling
export interface SupplierElasticity {
  mineral_id: string
  source_country: string
  substitute_country: string
  price_elasticity: number
  cross_elasticity: number
  substitution_lag_months: number
  max_substitution_capacity: number
  feasibility_score: number
  created_at: Date
}

export interface ElasticityMatrix {
  mineral_id: string
  suppliers: string[]
  elasticity_matrix: number[][]
  total_flexibility_score: number
  critical_dependencies: string[]
  created_at: Date
}

export class SupplyChainElasticityService {
  async calculatePriceElasticity(
    mineralId: string,
    sourceCountry: string,
    substituteCountry: string,
  ): Promise<SupplierElasticity> {
    const db = await getDatabase()

    const endDate = new Date()
    const startDate = new Date()
    startDate.setFullYear(startDate.getFullYear() - 2)

    // Get source country data
    const sourceData = await db
      .collection<TradeData>("trade_data")
      .find({
        mineral_id: mineralId,
        partner_country: sourceCountry,
        trade_type: "import",
        date: { $gte: startDate, $lte: endDate },
      })
      .sort({ date: 1 })
      .toArray()

    // Get substitute country data
    const substituteData = await db
      .collection<TradeData>("trade_data")
      .find({
        mineral_id: mineralId,
        partner_country: substituteCountry,
        trade_type: "import",
        date: { $gte: startDate, $lte: endDate },
      })
      .sort({ date: 1 })
      .toArray()

    // Calculate unit prices
    const sourcePrices = sourceData.map((d) => d.value_usd / d.quantity)
    const sourceVolumes = sourceData.map((d) => d.quantity)
    const substitutePrices = substituteData.map((d) => d.value_usd / d.quantity)
    const substituteVolumes = substituteData.map((d) => d.quantity)

    // Own-price elasticity (source)
    const priceElasticity = this.calculateOwnPriceElasticity(sourcePrices, sourceVolumes)

    // Cross-price elasticity (how substitute demand responds to source price)
    const crossElasticity = this.calculateCrossPriceElasticity(sourcePrices, substituteVolumes)

    // Estimate substitution lag using correlation with time shift
    const substitutionLag = this.estimateSubstitutionLag(sourceVolumes, substituteVolumes)

    // Max substitution capacity (current substitute volume as % of source)
    const avgSourceVolume = sourceVolumes.reduce((a, b) => a + b, 0) / sourceVolumes.length
    const avgSubstituteVolume = substituteVolumes.reduce((a, b) => a + b, 0) / substituteVolumes.length
    const maxSubstitution = (avgSubstituteVolume / avgSourceVolume) * 100

    // Feasibility score based on elasticity and capacity
    const feasibilityScore = this.calculateFeasibilityScore(crossElasticity, maxSubstitution, substitutionLag)

    const elasticity: SupplierElasticity = {
      mineral_id: mineralId,
      source_country: sourceCountry,
      substitute_country: substituteCountry,
      price_elasticity: priceElasticity,
      cross_elasticity: crossElasticity,
      substitution_lag_months: substitutionLag,
      max_substitution_capacity: maxSubstitution,
      feasibility_score: feasibilityScore,
      created_at: new Date(),
    }

    await db.collection<SupplierElasticity>("supplier_elasticity").insertOne(elasticity)

    return elasticity
  }

  private calculateOwnPriceElasticity(prices: number[], volumes: number[]): number {
    if (prices.length < 2) return 0

    const priceChanges = []
    const volumeChanges = []

    for (let i = 1; i < prices.length; i++) {
      const pctPriceChange = (prices[i] - prices[i - 1]) / prices[i - 1]
      const pctVolumeChange = (volumes[i] - volumes[i - 1]) / volumes[i - 1]

      if (Math.abs(pctPriceChange) > 0.01) {
        priceChanges.push(pctPriceChange)
        volumeChanges.push(pctVolumeChange)
      }
    }

    if (priceChanges.length === 0) return 0

    // Simple elasticity: average of % volume change / % price change
    const elasticities = priceChanges.map((p, i) => volumeChanges[i] / p)
    return elasticities.reduce((a, b) => a + b, 0) / elasticities.length
  }

  private calculateCrossPriceElasticity(sourcePrices: number[], substituteVolumes: number[]): number {
    const minLength = Math.min(sourcePrices.length, substituteVolumes.length)
    const priceChanges = []
    const volumeChanges = []

    for (let i = 1; i < minLength; i++) {
      const pctPriceChange = (sourcePrices[i] - sourcePrices[i - 1]) / sourcePrices[i - 1]
      const pctVolumeChange = (substituteVolumes[i] - substituteVolumes[i - 1]) / substituteVolumes[i - 1]

      if (Math.abs(pctPriceChange) > 0.01) {
        priceChanges.push(pctPriceChange)
        volumeChanges.push(pctVolumeChange)
      }
    }

    if (priceChanges.length === 0) return 0

    const elasticities = priceChanges.map((p, i) => volumeChanges[i] / p)
    return elasticities.reduce((a, b) => a + b, 0) / elasticities.length
  }

  private estimateSubstitutionLag(sourceVolumes: number[], substituteVolumes: number[]): number {
    let maxCorrelation = -1
    let bestLag = 0

    for (let lag = 0; lag <= 6 && lag < sourceVolumes.length - 1; lag++) {
      const correlation = this.calculateCorrelation(
        sourceVolumes.slice(0, -lag || sourceVolumes.length),
        substituteVolumes.slice(lag),
      )

      if (correlation > maxCorrelation) {
        maxCorrelation = correlation
        bestLag = lag
      }
    }

    return bestLag
  }

  private calculateCorrelation(x: number[], y: number[]): number {
    const n = Math.min(x.length, y.length)
    const meanX = x.slice(0, n).reduce((a, b) => a + b, 0) / n
    const meanY = y.slice(0, n).reduce((a, b) => a + b, 0) / n

    let numerator = 0
    let denomX = 0
    let denomY = 0

    for (let i = 0; i < n; i++) {
      const dx = x[i] - meanX
      const dy = y[i] - meanY
      numerator += dx * dy
      denomX += dx * dx
      denomY += dy * dy
    }

    return numerator / Math.sqrt(denomX * denomY)
  }

  private calculateFeasibilityScore(crossElasticity: number, maxSubstitution: number, lag: number): number {
    // Higher cross-elasticity = easier substitution
    const elasticityScore = Math.min(Math.abs(crossElasticity) * 20, 40)

    // Higher capacity = more feasible
    const capacityScore = Math.min(maxSubstitution, 40)

    // Lower lag = more feasible
    const lagScore = Math.max(0, 20 - lag * 2)

    return elasticityScore + capacityScore + lagScore
  }

  async generateElasticityMatrix(mineralId: string): Promise<ElasticityMatrix> {
    const db = await getDatabase()

    // Get all suppliers
    const suppliers = await db
      .collection<TradeData>("trade_data")
      .distinct("partner_country", { mineral_id: mineralId, trade_type: "import" })

    const n = suppliers.length
    const matrix: number[][] = Array(n)
      .fill(0)
      .map(() => Array(n).fill(0))

    // Calculate cross-elasticities
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i === j) {
          matrix[i][j] = 1 // Perfect self-substitution
        } else {
          const elasticity = await this.calculatePriceElasticity(mineralId, suppliers[i], suppliers[j])
          matrix[i][j] = elasticity.feasibility_score / 100
        }
      }
    }

    // Calculate total flexibility score (average off-diagonal)
    let sumOffDiag = 0
    let countOffDiag = 0
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i !== j) {
          sumOffDiag += matrix[i][j]
          countOffDiag++
        }
      }
    }
    const flexibilityScore = sumOffDiag / countOffDiag

    // Identify critical dependencies (low substitutability)
    const criticalDeps: string[] = []
    for (let i = 0; i < n; i++) {
      let maxSub = 0
      for (let j = 0; j < n; j++) {
        if (i !== j) maxSub = Math.max(maxSub, matrix[i][j])
      }
      if (maxSub < 0.3) criticalDeps.push(suppliers[i])
    }

    const result: ElasticityMatrix = {
      mineral_id: mineralId,
      suppliers,
      elasticity_matrix: matrix,
      total_flexibility_score: flexibilityScore,
      critical_dependencies: criticalDeps,
      created_at: new Date(),
    }

    await db.collection<ElasticityMatrix>("elasticity_matrices").insertOne(result)

    return result
  }

  static async calculateElasticity(mineralId: string) {
    const svc = new SupplyChainElasticityService()
    const matrix = await svc.generateElasticityMatrix(mineralId)
    return {
      mineral_id: mineralId,
      total_flexibility_score: matrix.total_flexibility_score,
      critical_dependencies: matrix.critical_dependencies,
      suppliers: matrix.suppliers,
    }
  }

  async calculateElasticity(mineralId: string) {
    return SupplyChainElasticityService.calculateElasticity(mineralId)
  }
}
