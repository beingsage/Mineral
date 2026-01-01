import { getDatabase } from "../mongodb"

// Feature 2: Downstream Industry Demand Modeling
export interface IndustryDemand {
  industry_name: string
  industry_code: string
  mineral_dependencies: Array<{
    mineral_id: string
    intensity: number // kg per unit output
    criticality: "essential" | "important" | "optional"
  }>
  demand_projection: {
    current_year: number
    projections: Array<{
      year: number
      output_units: number
      mineral_demand: Record<string, number>
    }>
  }
  growth_drivers: string[]
  created_at: Date
}

export interface InputOutputModel {
  mineral_id: string
  downstream_industries: Array<{
    industry: string
    input_coefficient: number // Mineral input per unit industry output
    demand_elasticity: number
  }>
  total_derived_demand: number
  demand_by_sector: Record<string, number>
  created_at: Date
}

export class DownstreamDemandService {
  /**
   * Static convenience method to run a downstream demand analysis for a mineral.
   * Returns a compact view used by UI and orchestrator.
   */
  static async analyzeDownstreamDemand(mineralId: string) {
    const svc = new DownstreamDemandService()
    return svc.analyzeDownstreamDemand(mineralId)
  }

  /** Instance wrapper for analyzeDownstreamDemand */
  async analyzeDownstreamDemand(mineralId: string) {
    // Build input-output model and aggregate demand for next 5 years
    const model = await this.buildInputOutputModel(mineralId)
    const currentYear = new Date().getFullYear()
    const aggregated = await this.aggregateMineralDemand(mineralId, currentYear)

    // Compute top sectors by demand share
    const total = aggregated.total_demand || 1
    const top_sectors = Object.entries(aggregated.by_industry)
      .map(([sector, demand]) => ({ sector, demand, demand_share: demand / total }))
      .sort((a, b) => b.demand - a.demand)

    return {
      mineral_id: mineralId,
      total_demand: aggregated.total_demand,
      by_industry: aggregated.by_industry,
      top_sectors,
      model,
    }
  }
  async buildInputOutputModel(mineralId: string): Promise<InputOutputModel> {
    const db = await getDatabase()

    // Define industries and their mineral intensity
    const industries = [
      {
        industry: "Electric Vehicles",
        input_coefficient: 0.08, // 80kg lithium per vehicle
        demand_elasticity: -1.2, // Elastic demand
      },
      {
        industry: "Battery Storage",
        input_coefficient: 0.15,
        demand_elasticity: -0.9,
      },
      {
        industry: "Electronics",
        input_coefficient: 0.02,
        demand_elasticity: -0.7,
      },
      {
        industry: "Renewable Energy",
        input_coefficient: 0.05,
        demand_elasticity: -0.8,
      },
      {
        industry: "Defense",
        input_coefficient: 0.03,
        demand_elasticity: -0.3, // Inelastic
      },
    ]

    // Calculate total derived demand
    let totalDemand = 0
    const demandBySector: Record<string, number> = {}

    for (const industry of industries) {
      // Get industry output projections (in production, from economic databases)
      const industryOutput = await this.getIndustryOutput(industry.industry)
      const mineralDemand = industryOutput * industry.input_coefficient

      demandBySector[industry.industry] = mineralDemand
      totalDemand += mineralDemand
    }

    const model: InputOutputModel = {
      mineral_id: mineralId,
      downstream_industries: industries,
      total_derived_demand: totalDemand,
      demand_by_sector: demandBySector,
      created_at: new Date(),
    }

    await db.collection<InputOutputModel>("input_output_models").insertOne(model)

    return model
  }

  private async getIndustryOutput(industryName: string): Promise<number> {
    // In production, fetch from economic databases
    // Simulated industry outputs (in thousands of units)
    const outputs: Record<string, number> = {
      "Electric Vehicles": 500000, // 500k vehicles
      "Battery Storage": 100000, // 100k MWh
      Electronics: 2000000, // 2M units
      "Renewable Energy": 50000, // 50 GW
      Defense: 10000, // 10k units
    }

    return outputs[industryName] || 0
  }

  async projectIndustryDemand(
    industryName: string,
    industryCode: string,
    projectionYears = 10,
  ): Promise<IndustryDemand> {
    const db = await getDatabase()

    // Define mineral dependencies for the industry
    const dependencies = this.getIndustryMineralDependencies(industryName)

    // Get growth rate for industry
    const growthRate = this.getIndustryGrowthRate(industryName)

    // Project demand
    const currentYear = new Date().getFullYear()
    const baseOutput = await this.getIndustryOutput(industryName)

    const projections = []
    for (let year = 1; year <= projectionYears; year++) {
      const futureOutput = baseOutput * Math.pow(1 + growthRate, year)

      const mineralDemand: Record<string, number> = {}
      for (const dep of dependencies) {
        mineralDemand[dep.mineral_id] = futureOutput * dep.intensity
      }

      projections.push({
        year: currentYear + year,
        output_units: futureOutput,
        mineral_demand: mineralDemand,
      })
    }

    const demand: IndustryDemand = {
      industry_name: industryName,
      industry_code: industryCode,
      mineral_dependencies: dependencies,
      demand_projection: {
        current_year: currentYear,
        projections,
      },
      growth_drivers: this.getGrowthDrivers(industryName),
      created_at: new Date(),
    }

    await db.collection<IndustryDemand>("industry_demand").insertOne(demand)

    return demand
  }

  private getIndustryMineralDependencies(industryName: string): IndustryDemand["mineral_dependencies"] {
    const dependencies: Record<string, IndustryDemand["mineral_dependencies"]> = {
      "Electric Vehicles": [
        { mineral_id: "lithium", intensity: 80, criticality: "essential" },
        { mineral_id: "cobalt", intensity: 15, criticality: "essential" },
        { mineral_id: "nickel", intensity: 35, criticality: "essential" },
        { mineral_id: "graphite", intensity: 50, criticality: "important" },
        { mineral_id: "rare_earths", intensity: 2, criticality: "important" },
      ],
      "Battery Storage": [
        { mineral_id: "lithium", intensity: 150, criticality: "essential" },
        { mineral_id: "cobalt", intensity: 25, criticality: "important" },
        { mineral_id: "vanadium", intensity: 40, criticality: "optional" },
      ],
      "Renewable Energy": [
        { mineral_id: "rare_earths", intensity: 500, criticality: "essential" },
        { mineral_id: "copper", intensity: 3000, criticality: "essential" },
        { mineral_id: "silicon", intensity: 5000, criticality: "essential" },
      ],
      Defense: [
        { mineral_id: "titanium", intensity: 200, criticality: "essential" },
        { mineral_id: "rare_earths", intensity: 50, criticality: "essential" },
        { mineral_id: "tungsten", intensity: 10, criticality: "important" },
      ],
    }

    return dependencies[industryName] || []
  }

  private getIndustryGrowthRate(industryName: string): number {
    const growthRates: Record<string, number> = {
      "Electric Vehicles": 0.25, // 25% annual growth
      "Battery Storage": 0.3,
      Electronics: 0.05,
      "Renewable Energy": 0.15,
      Defense: 0.03,
    }

    return growthRates[industryName] || 0.05
  }

  private getGrowthDrivers(industryName: string): string[] {
    const drivers: Record<string, string[]> = {
      "Electric Vehicles": [
        "Government EV adoption targets",
        "Declining battery costs",
        "Emissions regulations",
        "Consumer preference shift",
      ],
      "Battery Storage": [
        "Grid modernization",
        "Renewable energy intermittency",
        "Peak shaving demand",
        "Declining storage costs",
      ],
      "Renewable Energy": [
        "Net-zero commitments",
        "Cost competitiveness",
        "Energy security concerns",
        "Technology improvements",
      ],
      Defense: [
        "Geopolitical tensions",
        "Defense modernization programs",
        "Technology advancement",
        "National security priorities",
      ],
    }

    return drivers[industryName] || []
  }

  async aggregateMineralDemand(
    mineralId: string,
    targetYear: number,
  ): Promise<{
    total_demand: number
    by_industry: Record<string, number>
    growth_from_current: number
  }> {
    const db = await getDatabase()

    const allIndustries = await db.collection<IndustryDemand>("industry_demand").find({}).toArray()

    let totalDemand = 0
    const byIndustry: Record<string, number> = {}

    for (const industry of allIndustries) {
      const projection = industry.demand_projection.projections.find((p) => p.year === targetYear)

      if (projection && projection.mineral_demand[mineralId]) {
        const demand = projection.mineral_demand[mineralId]
        byIndustry[industry.industry_name] = demand
        totalDemand += demand
      }
    }

    // Get current demand
    const currentYear = new Date().getFullYear()
    let currentDemand = 0
    for (const industry of allIndustries) {
      const projection = industry.demand_projection.projections.find((p) => p.year === currentYear)
      if (projection && projection.mineral_demand[mineralId]) {
        currentDemand += projection.mineral_demand[mineralId]
      }
    }

    const growthFromCurrent = ((totalDemand - currentDemand) / currentDemand) * 100

    return {
      total_demand: totalDemand,
      by_industry: byIndustry,
      growth_from_current: growthFromCurrent,
    }
  }
}
