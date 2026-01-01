import { getDatabase } from "../mongodb"

// Feature 4: Domestic Capacity Ramp-Up Simulator
export interface CapacityRampUp {
  mineral_id: string
  scenario_name: string
  current_capacity: number
  target_capacity: number
  timeline_months: number
  investment_required_usd: number
  capacity_trajectory: Array<{
    month: number
    capacity: number
    production_rate: number
    cumulative_investment: number
  }>
  constraints: {
    geological_feasibility: number // 0-1
    technical_readiness: number
    environmental_clearance_time_months: number
    skilled_labor_availability: number
  }
  risks: Array<{
    risk: string
    probability: number
    impact: string
    mitigation: string
  }>
  created_at: Date
}

export class DomesticCapacityService {
  async simulateCapacityRampUp(
    mineralId: string,
    scenarioName: string,
    targetCapacity: number,
    timelineMonths: number,
  ): Promise<CapacityRampUp> {
    const db = await getDatabase()

    // Get current domestic production
    const currentCapacity = await this.getCurrentDomesticCapacity(mineralId)

    // Calculate investment required
    const investmentRequired = this.calculateInvestmentRequired(mineralId, currentCapacity, targetCapacity)

    // Check constraints
    const constraints = await this.assessConstraints(mineralId)

    // Generate capacity trajectory with S-curve (logistic growth)
    const trajectory = this.generateCapacityTrajectory(
      currentCapacity,
      targetCapacity,
      timelineMonths,
      investmentRequired,
      constraints,
    )

    // Identify risks
    const risks = this.identifyRampUpRisks(mineralId, targetCapacity, timelineMonths, constraints)

    const rampUp: CapacityRampUp = {
      mineral_id: mineralId,
      scenario_name: scenarioName,
      current_capacity: currentCapacity,
      target_capacity: targetCapacity,
      timeline_months: timelineMonths,
      investment_required_usd: investmentRequired,
      capacity_trajectory: trajectory,
      constraints,
      risks,
      created_at: new Date(),
    }

    await db.collection<CapacityRampUp>("capacity_rampup").insertOne(rampUp)

    return rampUp
  }

  static async assessDomesticCapacity(mineralId: string) {
    const svc = new DomesticCapacityService()
    const current = await svc.getCurrentDomesticCapacity(mineralId)
    const constraints = await svc.assessConstraints(mineralId)

    // Basic assessment summary
    const assessment = {
      mineral_id: mineralId,
      current_capacity: current,
      recommended_target_capacity: Math.round(current * 1.5),
      recommended_timeline_months: 24,
      investment_estimate_usd: svc.calculateInvestmentRequired(mineralId, current, Math.round(current * 1.5)),
      constraints,
    }

    return assessment
  }

  /** Instance wrapper for assessDomesticCapacity to support instance callers */
  async assessDomesticCapacity(mineralId: string) {
    return DomesticCapacityService.assessDomesticCapacity(mineralId)
  }

  private async getCurrentDomesticCapacity(mineralId: string): Promise<number> {
    const db = await getDatabase()

    // Get domestic production data
    const production = await db
      .collection("trade_data")
      .aggregate([
        {
          $match: {
            mineral_id: mineralId,
            trade_type: "export",
            reporter_country: "India",
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$quantity" },
          },
        },
      ])
      .toArray()

    // Assume exports are 20% of production (rest is domestic consumption)
    return production[0] ? production[0].total / 0.2 : 1000 // Default 1000 units
  }

  private calculateInvestmentRequired(mineralId: string, current: number, target: number): number {
    const capacityIncrease = target - current

    // Investment per unit of capacity varies by mineral type
    // Mining + processing + infrastructure
    const costPerUnit: Record<string, number> = {
      lithium: 50000, // $50k per ton annual capacity
      cobalt: 40000,
      nickel: 35000,
      rare_earths: 80000,
      graphite: 20000,
    }

    const baseCost = 50000 // Default
    const investmentPerUnit = costPerUnit[mineralId] || baseCost

    return capacityIncrease * investmentPerUnit
  }

  private async assessConstraints(mineralId: string): Promise<CapacityRampUp["constraints"]> {
    // In production, this would query geological surveys, environmental databases, labor markets

    // Simulated constraint assessment
    return {
      geological_feasibility: 0.7, // 70% - moderate reserves
      technical_readiness: 0.6, // 60% - some technology gaps
      environmental_clearance_time_months: 18, // 1.5 years for clearances
      skilled_labor_availability: 0.5, // 50% - labor shortage
    }
  }

  private generateCapacityTrajectory(
    current: number,
    target: number,
    months: number,
    investment: number,
    constraints: CapacityRampUp["constraints"],
  ): CapacityRampUp["capacity_trajectory"] {
    const trajectory: CapacityRampUp["capacity_trajectory"] = []

    // S-curve parameters (logistic growth)
    const L = target // Carrying capacity
    const k = 4 / months // Growth rate
    const x0 = months / 2 // Midpoint

    // Constraint adjustment factor
    const constraintFactor =
      constraints.geological_feasibility * 0.3 +
      constraints.technical_readiness * 0.3 +
      constraints.skilled_labor_availability * 0.4

    // Environmental clearance causes initial delay
    const delayMonths = Math.min(constraints.environmental_clearance_time_months, months * 0.3)

    for (let month = 0; month <= months; month++) {
      let capacity = current
      let productionRate = 0

      if (month >= delayMonths) {
        const adjustedMonth = month - delayMonths
        const adjustedMonths = months - delayMonths
        const adjustedK = 4 / adjustedMonths
        const adjustedX0 = adjustedMonths / 2

        // Logistic function
        capacity = current + (L - current) / (1 + Math.exp(-adjustedK * (adjustedMonth - adjustedX0)))

        // Apply constraint factor
        capacity = current + (capacity - current) * constraintFactor

        productionRate = month > 0 ? capacity - trajectory[month - 1].capacity : 0
      }

      const cumulativeInvestment = (month / months) * investment * Math.min(1, month / delayMonths)

      trajectory.push({
        month,
        capacity,
        production_rate: productionRate,
        cumulative_investment: cumulativeInvestment,
      })
    }

    return trajectory
  }

  private identifyRampUpRisks(
    mineralId: string,
    targetCapacity: number,
    timelineMonths: number,
    constraints: CapacityRampUp["constraints"],
  ): CapacityRampUp["risks"] {
    const risks: CapacityRampUp["risks"] = []

    if (constraints.geological_feasibility < 0.6) {
      risks.push({
        risk: "Geological Uncertainty",
        probability: 0.6,
        impact: "May not achieve full target capacity due to reserve limitations",
        mitigation: "Conduct comprehensive geological surveys before committing to full investment",
      })
    }

    if (constraints.technical_readiness < 0.7) {
      risks.push({
        risk: "Technology Gap",
        probability: 0.5,
        impact: "Delays in achieving production targets due to technical challenges",
        mitigation: "Establish technology partnerships and conduct pilot projects",
      })
    }

    if (constraints.skilled_labor_availability < 0.6) {
      risks.push({
        risk: "Labor Shortage",
        probability: 0.7,
        impact: "Slower ramp-up due to insufficient skilled workforce",
        mitigation: "Invest in training programs and international expert recruitment",
      })
    }

    if (constraints.environmental_clearance_time_months > 24) {
      risks.push({
        risk: "Regulatory Delays",
        probability: 0.8,
        impact: `${constraints.environmental_clearance_time_months} month delay in project start`,
        mitigation: "Early engagement with regulatory bodies and pre-clearance preparation",
      })
    }

    if (timelineMonths < 36) {
      risks.push({
        risk: "Aggressive Timeline",
        probability: 0.6,
        impact: "Cost overruns and quality issues due to rushed execution",
        mitigation: "Build contingency buffers and phased rollout approach",
      })
    }

    return risks
  }

  async compareScenarios(
    mineralId: string,
    scenarios: Array<{ name: string; targetCapacity: number; timelineMonths: number }>,
  ): Promise<{
    scenarios: CapacityRampUp[]
    comparison: {
      most_feasible: string
      fastest: string
      most_cost_effective: string
      recommendation: string
    }
  }> {
    const rampUps: CapacityRampUp[] = []

    for (const scenario of scenarios) {
      const rampUp = await this.simulateCapacityRampUp(
        mineralId,
        scenario.name,
        scenario.targetCapacity,
        scenario.timelineMonths,
      )
      rampUps.push(rampUp)
    }

    // Analyze scenarios
    let mostFeasible = rampUps[0]
    let fastest = rampUps[0]
    let mostCostEffective = rampUps[0]

    for (const rampUp of rampUps) {
      const feasibilityScore = Object.values(rampUp.constraints).reduce((a, b) => {
        const val = typeof b === "number" ? b : 0
        return a + val
      }, 0)

      const mostFeasibleScore = Object.values(mostFeasible.constraints).reduce((a, b) => {
        const val = typeof b === "number" ? b : 0
        return a + val
      }, 0)

      if (feasibilityScore > mostFeasibleScore) {
        mostFeasible = rampUp
      }

      if (rampUp.timeline_months < fastest.timeline_months) {
        fastest = rampUp
      }

      const costPerUnit = rampUp.investment_required_usd / rampUp.target_capacity
      const mostCostEffectiveCostPerUnit = mostCostEffective.investment_required_usd / mostCostEffective.target_capacity

      if (costPerUnit < mostCostEffectiveCostPerUnit) {
        mostCostEffective = rampUp
      }
    }

    const recommendation =
      mostFeasible === mostCostEffective
        ? `Recommend "${mostFeasible.scenario_name}" as it balances feasibility and cost-effectiveness`
        : `Recommend "${mostFeasible.scenario_name}" for highest success probability, ` +
          `or "${mostCostEffective.scenario_name}" for best ROI`

    return {
      scenarios: rampUps,
      comparison: {
        most_feasible: mostFeasible.scenario_name,
        fastest: fastest.scenario_name,
        most_cost_effective: mostCostEffective.scenario_name,
        recommendation,
      },
    }
  }
}
