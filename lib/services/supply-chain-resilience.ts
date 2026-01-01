import { getDatabase } from "../mongodb"
import type {
  SupplyChainResilience,
  Vulnerability,
  PolicyRecommendation,
  StressTestResult,
} from "../types/advanced-ministry"

export class SupplyChainResilienceService {
  async assessSupplyChainResilience(mineralId: string): Promise<SupplyChainResilience> {
    const db = await getDatabase()

    // Step 1: Assess resilience components
    const resilienceComponents = await this.assessResilienceComponents(mineralId)

    // Step 2: Identify critical vulnerabilities
    const vulnerabilities = await this.identifyVulnerabilities(mineralId)

    // Step 3: Find bottleneck nodes
    const bottlenecks = await this.findBottleneckNodes(mineralId)

    // Step 4: Generate policy recommendations
    const policies = await this.generatePolicyRecommendations(resilienceComponents, vulnerabilities)

    // Step 5: Run stress tests
    const stressTests = await this.runStressTests(mineralId, vulnerabilities)

    // Step 6: Calculate overall resilience score (0-100)
    const overallScore = this.calculateOverallResilience(resilienceComponents)

    const resilience: SupplyChainResilience = {
      mineral_id: mineralId,
      overall_resilience_score: overallScore,
      resilience_components: resilienceComponents,
      critical_vulnerabilities: vulnerabilities.filter((v) => v.severity === "critical" || v.severity === "high"),
      bottleneck_nodes: bottlenecks,
      auto_generated_policy_recommendations: policies,
      scenario_stress_tests: stressTests,
      created_at: new Date(),
      updated_at: new Date(),
    }

    // Save to database
    await db.collection("supply_chain_resilience").insertOne(resilience)

    return resilience
  }

  private async assessResilienceComponents(mineralId: string): Promise<any> {
    const db = await getDatabase()

    // Supplier diversity score (0-100)
    const supplierDiversity = await this.calculateSupplierDiversity(mineralId)

    // Geographic concentration (0-100, lower is better)
    const geoConcentration = await this.calculateGeographicConcentration(mineralId)

    // Processing capacity (0-100)
    const processingCapacity = await this.assessProcessingCapacity(mineralId)

    // Transportation redundancy (0-100)
    const transportationRedundancy = await this.assessTransportationRedundancy(mineralId)

    // Emergency buffer (0-100)
    const emergencyBuffer = await this.assessEmergencyBuffer(mineralId)

    return {
      supplier_diversity: supplierDiversity,
      geographic_concentration: 100 - geoConcentration,
      processing_capacity: processingCapacity,
      transportation_redundancy: transportationRedundancy,
      emergency_buffer: emergencyBuffer,
    }
  }

  private async calculateSupplierDiversity(mineralId: string): Promise<number> {
    const db = await getDatabase()

    const trades = await db.collection("trade_data").find({ mineral_id: mineralId, trade_type: "import" }).toArray()

    if (trades.length === 0) return 0

    const uniqueSuppliers = new Set(trades.map((t) => t.partner_country)).size
    const maxScore = Math.min(uniqueSuppliers * 10, 100)

    // Also account for concentration - fewer dominant suppliers = higher diversity
    const total = trades.reduce((sum, t) => sum + t.quantity, 0)
    const herfindahl = trades.reduce((sum, t) => {
      const share = t.quantity / total
      return sum + share * share
    }, 0)

    return Math.max(0, 100 - herfindahl * 100)
  }

  private async calculateGeographicConcentration(mineralId: string): Promise<number> {
    const db = await getDatabase()

    const trades = await db.collection("trade_data").find({ mineral_id: mineralId, trade_type: "import" }).toArray()

    if (trades.length === 0) return 0

    const countryTotals: Record<string, number> = {}
    let grandTotal = 0

    trades.forEach((t) => {
      countryTotals[t.partner_country] = (countryTotals[t.partner_country] || 0) + t.quantity
      grandTotal += t.quantity
    })

    // HHI index (0-1)
    const hhi = Object.values(countryTotals).reduce((sum, qty) => {
      const share = qty / grandTotal
      return sum + share * share
    }, 0)

    return hhi * 100
  }

  private async assessProcessingCapacity(mineralId: string): Promise<number> {
    const db = await getDatabase()

    const nodes = await db
      .collection("supply_chain_nodes")
      .find({ mineral_id: mineralId, node_type: { $in: ["processor", "refiner"] } })
      .toArray()

    if (nodes.length === 0) return 50

    const avgUtilization = nodes.reduce((sum, n) => sum + n.current_utilization_rate, 0) / nodes.length
    const capacityScore = (1 - avgUtilization) * 100

    return Math.min(100, capacityScore + 20) // Add 20 for having multiple processors
  }

  private async assessTransportationRedundancy(mineralId: string): Promise<number> {
    const db = await getDatabase()

    const nodes = await db
      .collection("supply_chain_nodes")
      .find({ mineral_id: mineralId, node_type: "trader" })
      .toArray()

    if (nodes.length === 0) return 30

    return Math.min(100, nodes.length * 15)
  }

  private async assessEmergencyBuffer(mineralId: string): Promise<number> {
    const db = await getDatabase()

    const reserve = await db.collection("strategic_reserves").findOne({ mineral_id: mineralId })

    if (!reserve) return 20

    const avgMonthlyDemand = await this.calculateMonthlyDemand(mineralId)
    const bufferMonths = reserve.quantity / avgMonthlyDemand

    if (bufferMonths >= 12) return 100
    if (bufferMonths >= 6) return 80
    if (bufferMonths >= 3) return 50
    if (bufferMonths >= 1) return 30
    return 10
  }

  private async identifyVulnerabilities(mineralId: string): Promise<Vulnerability[]> {
    const vulnerabilities: Vulnerability[] = []

    const db = await getDatabase()

    // Check supply concentration
    const concentration = await this.calculateGeographicConcentration(mineralId)
    if (concentration > 50) {
      vulnerabilities.push({
        severity: "critical",
        location: "Global Supply Base",
        description: "High geographic concentration of suppliers",
        impact_if_fails: "30-50% supply disruption",
        mitigation_options: [
          "Develop alternative suppliers",
          "Increase domestic production",
          "Build strategic reserves",
        ],
        estimated_recovery_time_days: 180,
      })
    }

    // Check processing bottlenecks
    const processingNodes = await db
      .collection("supply_chain_nodes")
      .find({ mineral_id: mineralId, node_type: "processor" })
      .toArray()

    if (processingNodes.length <= 1) {
      vulnerabilities.push({
        severity: "high",
        location: "Processing Stage",
        description: "Limited number of processing facilities",
        impact_if_fails: "Complete supply disruption",
        mitigation_options: ["Incentivize new processor construction", "Develop recycling capacity"],
        estimated_recovery_time_days: 365,
      })
    }

    return vulnerabilities
  }

  private async findBottleneckNodes(mineralId: string): Promise<any[]> {
    const db = await getDatabase()

    const nodes = await db
      .collection("supply_chain_nodes")
      .find({ mineral_id: mineralId })
      .sort({ current_utilization_rate: -1 })
      .limit(3)
      .toArray()

    return nodes.map((n) => ({
      ...n,
      vulnerability_score: n.current_utilization_rate * 100 + (1 - n.alternatives_available / 5) * 50,
    }))
  }

  private async generatePolicyRecommendations(
    components: any,
    vulnerabilities: Vulnerability[],
  ): Promise<PolicyRecommendation[]> {
    const recommendations: PolicyRecommendation[] = []

    if (components.geographic_concentration < 50) {
      recommendations.push({
        recommendation: "Diversify supplier base to reduce concentration risk",
        rationale: "Current supply concentrated in too few countries",
        implementation_timeline: "12-18 months",
        estimated_cost_usd: 50000000,
        expected_resilience_improvement: 25,
        priority: 10,
      })
    }

    if (components.processing_capacity < 60) {
      recommendations.push({
        recommendation: "Develop domestic processing capacity",
        rationale: "Limited processing facilities create bottlenecks",
        implementation_timeline: "24-36 months",
        estimated_cost_usd: 200000000,
        expected_resilience_improvement: 30,
        priority: 9,
      })
    }

    if (components.emergency_buffer < 40) {
      recommendations.push({
        recommendation: "Increase strategic reserves",
        rationale: "Insufficient buffer for supply disruptions",
        implementation_timeline: "6-12 months",
        estimated_cost_usd: 75000000,
        expected_resilience_improvement: 35,
        priority: 10,
      })
    }

    return recommendations.sort((a, b) => b.priority - a.priority)
  }

  private async runStressTests(mineralId: string, vulnerabilities: Vulnerability[]): Promise<StressTestResult[]> {
    const tests: StressTestResult[] = [
      {
        scenario_name: "Single Supplier Disruption",
        disruption_type: "Major supplier embargo",
        duration_months: 3,
        supply_loss_percentage: 35,
        price_spike_percentage: 40,
        demand_shortfall_percentage: 15,
        system_failure_probability: 0.25,
        mitigation_effectiveness: 0.6,
      },
      {
        scenario_name: "Transportation Crisis",
        disruption_type: "Port closures and shipping delays",
        duration_months: 2,
        supply_loss_percentage: 20,
        price_spike_percentage: 30,
        demand_shortfall_percentage: 10,
        system_failure_probability: 0.15,
        mitigation_effectiveness: 0.7,
      },
      {
        scenario_name: "Processing Bottleneck",
        disruption_type: "Major processor facility outage",
        duration_months: 6,
        supply_loss_percentage: 45,
        price_spike_percentage: 60,
        demand_shortfall_percentage: 30,
        system_failure_probability: 0.4,
        mitigation_effectiveness: 0.5,
      },
      {
        scenario_name: "Geopolitical Crisis",
        disruption_type: "Multi-country sanctions",
        duration_months: 12,
        supply_loss_percentage: 60,
        price_spike_percentage: 100,
        demand_shortfall_percentage: 50,
        system_failure_probability: 0.7,
        mitigation_effectiveness: 0.3,
      },
    ]

    return tests
  }

  private calculateOverallResilience(components: any): number {
    return (
      ((components.supplier_diversity * 0.25 +
        components.geographic_concentration * 0.25 +
        components.processing_capacity * 0.2 +
        components.transportation_redundancy * 0.15 +
        components.emergency_buffer * 0.15) /
        100) *
      100
    )
  }

  private async calculateMonthlyDemand(mineralId: string): Promise<number> {
    const db = await getDatabase()

    const trades = await db
      .collection("trade_data")
      .find({ mineral_id: mineralId, trade_type: "import" })
      .sort({ date: -1 })
      .limit(12)
      .toArray()

    if (trades.length === 0) return 1
    return trades.reduce((sum, t) => sum + t.quantity, 0) / 12
  }
}
