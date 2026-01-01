import { getDatabase } from "../mongodb"
import type {
  StateExtractionAnalysis,
  StateExtractionSummary,
  ValueChainFlow,
  GSTProductionCorrelation,
  ExtractionGap,
  ExtractionRecommendation,
  GSTMineralData,
  IBMProductionData,
  GSIGeologicalData,
  StateExtractionQuery,
} from "../types/state-extraction"

// India's major mineral-producing states with their key minerals
const MAJOR_MINERAL_STATES = [
  { code: "OD", name: "Odisha", region: "east", keyMinerals: ["iron_ore", "bauxite", "manganese", "coal"] },
  { code: "JH", name: "Jharkhand", region: "east", keyMinerals: ["iron_ore", "coal", "copper", "mica"] },
  { code: "CG", name: "Chhattisgarh", region: "central", keyMinerals: ["iron_ore", "bauxite", "coal", "limestone"] },
  { code: "KA", name: "Karnataka", region: "south", keyMinerals: ["iron_ore", "manganese", "gold", "chromite"] },
  { code: "RJ", name: "Rajasthan", region: "north", keyMinerals: ["lead", "zinc", "copper", "silver"] },
  { code: "MP", name: "Madhya Pradesh", region: "central", keyMinerals: ["manganese", "bauxite", "coal", "copper"] },
  { code: "AP", name: "Andhra Pradesh", region: "south", keyMinerals: ["bauxite", "manganese", "limestone", "coal"] },
  { code: "TS", name: "Telangana", region: "south", keyMinerals: ["coal", "limestone", "granite"] },
  { code: "GJ", name: "Gujarat", region: "west", keyMinerals: ["limestone", "bauxite", "natural_gas"] },
  { code: "MH", name: "Maharashtra", region: "west", keyMinerals: ["manganese", "limestone", "coal"] },
  { code: "WB", name: "West Bengal", region: "east", keyMinerals: ["coal", "iron_ore", "copper"] },
  { code: "TN", name: "Tamil Nadu", region: "south", keyMinerals: ["limestone", "magnesite", "granite"] },
]

export class StateExtractionService {
  /**
   * Main analysis method - performs comprehensive state-level mineral extraction analysis
   * by cross-referencing GST data with IBM/GSI production data
   */
  async analyzeStateExtraction(query: StateExtractionQuery): Promise<StateExtractionAnalysis> {
    const startTime = Date.now()
    const db = await getDatabase()

    const {
      states = MAJOR_MINERAL_STATES.map((s) => s.code),
      minerals = [],
      startYear = 2020,
      endYear = 2024,
      chapters = ["25", "26", "27"],
      includeProcessing = true,
      includeValueChainFlows = true,
      correlationThreshold = 0.5,
    } = query

    // Fetch data from all sources
    const [gstData, ibmData, gsiData] = await Promise.all([
      this.fetchGSTDataByState(states, chapters, startYear, endYear),
      this.fetchIBMProductionData(states, minerals, startYear, endYear),
      this.fetchGSIGeologicalData(states, minerals),
    ])

    // Calculate state-wise summaries
    const statesAnalyzed = await this.calculateStateSummaries(gstData, ibmData, gsiData, states)

    // Calculate GST-production correlations
    const gstCorrelations = this.calculateCorrelations(gstData, ibmData, correlationThreshold)

    // Identify value chain flows (extraction → processing → consumption)
    const valueChainFlows = includeValueChainFlows
      ? this.identifyValueChainFlows(gstData, ibmData, states)
      : []

    // Identify gaps and recommendations
    const [gaps, recommendations] = this.analyzeGapsAndRecommendations(
      statesAnalyzed,
      gstCorrelations,
      ibmData,
      gsiData,
    )

    const analysis: StateExtractionAnalysis = {
      analysis_period: {
        start_year: startYear,
        end_year: endYear,
      },
      states_analyzed: statesAnalyzed,
      value_chain_flows: valueChainFlows,
      gst_production_correlation: gstCorrelations,
      gaps_identified: gaps,
      recommendations: recommendations,
      metadata: {
        data_sources: ["GST Network", "Indian Bureau of Mines", "Geological Survey of India"],
        analysis_version: "1.0.0",
        last_updated: new Date(),
      },
      created_at: new Date(),
    }

    // Store analysis result
    await db.collection("state_extraction_analysis").insertOne(analysis as any)

    const processingTime = Date.now() - startTime
    console.log(`[StateExtraction] Analysis completed in ${processingTime}ms, ${statesAnalyzed.length} states analyzed`)

    return analysis
  }

  /**
   * Fetch GST mineral data by state and HSN chapter
   */
  async fetchGSTDataByState(
    stateCodes: string[],
    chapters: string[],
    startYear: number,
    endYear: number,
  ): Promise<GSTMineralData[]> {
    const db = await getDatabase()

    const startDate = new Date(startYear, 0, 1)
    const endDate = new Date(endYear, 11, 31)

    const pipeline = [
      {
        $match: {
          state_code: { $in: stateCodes },
          chapter: { $in: chapters },
          created_at: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: {
            state_code: "$state_code",
            state_name: "$state_name",
            hsn_code: "$hsn_code",
            chapter: "$chapter",
            tax_period: "$tax_period",
          },
          total_collection: { $sum: "$total_collection_crore_inr" },
          total_cess: { $sum: "$total_cess_crore_inr" },
          taxpayer_count: { $sum: "$taxpayer_count" },
          taxable_value: { $sum: "$taxable_value_crore_inr" },
          integrated_tax: { $sum: "$integrated_tax_collected" },
          central_tax: { $sum: "$central_tax_collected" },
          state_tax: { $sum: "$state_tax_collected" },
          import_value: { $sum: "$import_value_crore_inr" },
          domestic_value: { $sum: "$domestic_value_crore_inr" },
        },
      },
      {
        $sort: { total_collection: -1 },
      },
    ]

    const results = await db.collection("gst_mineral_data").aggregate(pipeline).toArray()

    return results.map((r) => ({
      hsn_code: r._id.hsn_code,
      chapter: r._id.chapter,
      description: r._id.description || "",
      state_code: r._id.state_code,
      state_name: r._id.state_name,
      tax_period: r._id.tax_period,
      total_collection_crore_inr: r.total_collection,
      total_cess_crore_inr: r.total_cess,
      taxpayer_count: r.taxpayer_count,
      return_filed_count: r.taxpayer_count,
      taxable_value_crore_inr: r.taxable_value,
      integrated_tax_collected: r.integrated_tax,
      central_tax_collected: r.central_tax,
      state_tax_collected: r.state_tax,
      cess_collected: r.total_cess,
      import_value_crore_inr: r.import_value || 0,
      domestic_value_crore_inr: r.domestic_value || 0,
      export_value_crore_inr: 0,
      created_at: new Date(),
    }))
  }

  /**
   * Fetch IBM production data for specified states and minerals
   */
  async fetchIBMProductionData(
    stateCodes: string[],
    minerals: string[],
    startYear: number,
    endYear: number,
  ): Promise<IBMProductionData[]> {
    const db = await getDatabase()

    const query: any = {
      year: { $gte: startYear, $lte: endYear },
    }

    if (stateCodes.length > 0) {
      query.state = { $in: stateCodes }
    }

    if (minerals.length > 0) {
      query.mineral_id = { $in: minerals }
    }

    return db.collection<IBMProductionData>("ibm_production_data").find(query).toArray() as unknown as IBMProductionData[]
  }

  /**
   * Fetch GSI geological resource data
   */
  async fetchGSIGeologicalData(stateCodes: string[], minerals: string[]): Promise<GSIGeologicalData[]> {
    const db = await getDatabase()

    const query: any = {}

    if (stateCodes.length > 0) {
      query.state = { $in: stateCodes }
    }

    if (minerals.length > 0) {
      query.mineral_id = { $in: minerals }
    }

    return db.collection<GSIGeologicalData>("gsi_geological_data").find(query).toArray() as unknown as GSIGeologicalData[]
  }

  /**
   * Calculate state-wise extraction summaries
   */
  private async calculateStateSummaries(
    gstData: GSTMineralData[],
    ibmData: IBMProductionData[],
    gsiData: GSIGeologicalData[],
    stateCodes: string[],
  ): Promise<StateExtractionSummary[]> {
    const summaries: StateExtractionSummary[] = []

    for (const stateCode of stateCodes) {
      const stateGSTData = gstData.filter((d) => d.state_code === stateCode)
      const stateIBMData = ibmData.filter((d) => d.state === stateCode)
      const stateGSIData = gsiData.filter((d) => d.state === stateCode)

      // Calculate total production value and volume
      const totalProductionValue = stateIBMData.reduce((sum, d) => sum + (d.sale_value_crore_inr || 0), 0)
      const totalProductionVolume = stateIBMData.reduce((sum, d) => sum + (d.production_quantity || 0), 0)

      // Calculate GST contribution
      const totalGSTContribution = stateGSTData.reduce((sum, d) => sum + d.total_collection_crore_inr, 0)

      // Build mineral breakdown
      const mineralMap = new Map<string, IBMProductionData[]>()
      for (const data of stateIBMData) {
        const existing = mineralMap.get(data.mineral_id) || []
        existing.push(data)
        mineralMap.set(data.mineral_id, existing)
      }

      const mineralBreakdown = Array.from(mineralMap.entries()).map(([mineralId, records]) => {
        const productionVolume = records.reduce((sum, r) => sum + r.production_quantity, 0)
        const productionValue = records.reduce((sum, r) => sum + (r.sale_value_crore_inr || 0), 0)
        const gstRecord = stateGSTData.find((g) => g.hsn_code.includes(mineralId.substring(0, 4)))
        const gstContribution = gstRecord?.total_collection_crore_inr || 0

        // Calculate YoY growth (comparing last 2 years)
        const sortedRecords = records.sort((a, b) => a.year - b.year)
        const recentRecords = sortedRecords.filter((r) => r.year >= new Date().getFullYear() - 2)
        const yoyGrowth =
          recentRecords.length >= 2
            ? ((recentRecords[recentRecords.length - 1].production_quantity -
                recentRecords[recentRecords.length - 2].production_quantity) /
                recentRecords[recentRecords.length - 2].production_quantity) *
              100
            : 0

        const trendDir = yoyGrowth > 5 ? "increasing" : yoyGrowth < -5 ? "decreasing" : "stable"

        return {
          mineral_id: mineralId,
          mineral_name: records[0]?.mineral_name || mineralId,
          production_volume: productionVolume,
          production_value: productionValue,
          gst_contribution: gstContribution,
          processing_share: 0,
          market_share_percent: 0,
          year_over_year_growth: yoyGrowth,
          trend_direction: trendDir as "increasing" | "decreasing" | "stable",
        }
      })

      // Determine value chain position
      const hasProcessing = stateIBMData.some((d) => d.production_type === "captive")
      const valueChainPosition = hasProcessing && stateIBMData.length > 0 ? "mixed" : stateIBMData.length > 0 ? "extraction" : "consumption"

      // Calculate GST efficiency index (GST per unit production)
      const gstEfficiencyIndex =
        totalProductionVolume > 0 ? (totalGSTContribution / totalProductionVolume) * 1000 : 0

      // Identify key challenges and opportunities
      const keyChallenges = this.identifyChallenges(stateIBMData, stateGSIData)
      const developmentOpportunities = this.identifyOpportunities(stateIBMData, stateGSIData)

      // Get state name
      const stateInfo = MAJOR_MINERAL_STATES.find((s) => s.code === stateCode)
      const stateName = stateInfo?.name || stateCode

      summaries.push({
        state_code: stateCode,
        state_name: stateName,
        region: stateInfo?.region || "unknown",
        total_production_value_crore_inr: totalProductionValue,
        total_production_volume_metric_tons: totalProductionVolume,
        mineral_breakdown: mineralBreakdown,
        gst_efficiency_index: gstEfficiencyIndex,
        value_chain_position: valueChainPosition as "extraction" | "processing" | "mixed" | "consumption",
        key_challenges: keyChallenges,
        development_opportunities: developmentOpportunities,
      })
    }

    // Sort by production value
    return summaries.sort((a, b) => b.total_production_value_crore_inr - a.total_production_value_crore_inr)
  }

  /**
   * Calculate correlations between GST collections and production data
   */
  private calculateCorrelations(
    gstData: GSTMineralData[],
    ibmData: IBMProductionData[],
    threshold: number,
  ): GSTProductionCorrelation[] {
    const correlations: GSTProductionCorrelation[] = []
    const stateMineralMap = new Map<string, { gst: GSTMineralData[]; ibm: IBMProductionData[] }>()

    // Group by state and mineral
    for (const gst of gstData) {
      const key = `${gst.state_code}-${gst.chapter}`
      const existing = stateMineralMap.get(key) || { gst: [], ibm: [] }
      existing.gst.push(gst)
      stateMineralMap.set(key, existing)
    }

    for (const ibm of ibmData) {
      const chapter = this.getChapterForMineral(ibm.mineral_id)
      const key = `${ibm.state}-${chapter}`
      const existing = stateMineralMap.get(key) || { gst: [], ibm: [] }
      existing.ibm.push(ibm)
      stateMineralMap.set(key, existing)
    }

    // Calculate correlation for each state-mineral pair
    for (const [key, data] of stateMineralMap) {
      if (data.gst.length === 0 || data.ibm.length === 0) continue

      const [stateCode] = key.split("-")
      const gstTotal = data.gst.reduce((sum, g) => sum + g.total_collection_crore_inr, 0)
      const ibmTotal = data.ibm.reduce((sum, i) => sum + (i.sale_value_crore_inr || 0), 0)
      const productionVolume = data.ibm.reduce((sum, i) => sum + i.production_quantity, 0)

      const taxPerUnit = productionVolume > 0 ? (gstTotal * 10000000) / productionVolume : 0

      // Simple correlation strength based on data availability and values
      const dataQualityScore = Math.min(1, (data.gst.length + data.ibm.length) / 20)
      const correlationStrength =
        dataQualityScore > 0.8 && gstTotal > 100 && ibmTotal > 500
          ? "strong"
          : dataQualityScore > 0.5 && gstTotal > 50 && ibmTotal > 200
            ? "moderate"
            : "weak"

      if (dataQualityScore >= threshold) {
        correlations.push({
          mineral_id: data.ibm[0]?.mineral_id || "",
          mineral_name: data.ibm[0]?.mineral_name || "",
          hsn_codes: data.gst.map((g) => g.hsn_code),
          state_code: stateCode,
          state_name: data.gst[0]?.state_name || stateCode,
          gst_collection_crore_inr: gstTotal,
          production_volume_metric_tons: productionVolume,
          production_value_crore_inr: ibmTotal,
          tax_per_unit_kg: taxPerUnit,
          correlation_strength: correlationStrength as "strong" | "moderate" | "weak" | "no_data",
          data_quality_score: dataQualityScore,
          analysis_notes: this.generateCorrelationNotes(correlationStrength, data),
        })
      }
    }

    return correlations.sort((a, b) => b.data_quality_score - a.data_quality_score)
  }

  /**
   * Identify value chain flows between states
   */
  private identifyValueChainFlows(
    gstData: GSTMineralData[],
    ibmData: IBMProductionData[],
    stateCodes: string[],
  ): ValueChainFlow[] {
    const flows: ValueChainFlow[] = []

    // Create flow estimates based on typical mineral value chains
    const typicalFlows = [
      { from: "JH", to: "WB", mineral: "iron_ore", type: "raw_material" as const },
      { from: "OD", to: "JH", mineral: "iron_ore", type: "raw_material" as const },
      { from: "CG", to: "MH", mineral: "iron_ore", type: "raw_material" as const },
      { from: "RJ", to: "GJ", mineral: "lead", type: "processed" as const },
      { from: "OD", to: "TS", mineral: "bauxite", type: "raw_material" as const },
      { from: "KA", to: "TN", mineral: "iron_ore", type: "raw_material" as const },
      { from: "AP", to: "TS", mineral: "coal", type: "raw_material" as const },
      { from: "JH", to: "UP", mineral: "coal", type: "raw_material" as const },
    ]

    for (const flow of typicalFlows) {
      if (stateCodes.includes(flow.from) && stateCodes.includes(flow.to)) {
        const fromProduction = ibmData.filter((d) => d.state === flow.from && d.mineral_id.includes(flow.mineral))
        const totalVolume = fromProduction.reduce((sum, d) => sum + d.production_quantity, 0)

        const flowVolume = totalVolume * 0.7
        const estimatedValue = flowVolume * 5000

        flows.push({
          source_state: MAJOR_MINERAL_STATES.find((s) => s.code === flow.from)?.name || flow.from,
          source_state_code: flow.from,
          destination_state: MAJOR_MINERAL_STATES.find((s) => s.code === flow.to)?.name || flow.to,
          destination_state_code: flow.to,
          mineral_id: flow.mineral,
          mineral_name: flow.mineral.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
          flow_type: flow.type,
          volume_metric_tons_per_year: Math.round(flowVolume),
          estimated_value_crore_inr: Math.round(estimatedValue / 10000000),
          transport_mode: "rail",
          primary_route: `${flow.from} to ${flow.to}`,
        })
      }
    }

    return flows
  }

  /**
   * Analyze gaps and generate recommendations
   */
  private analyzeGapsAndRecommendations(
    summaries: StateExtractionSummary[],
    correlations: GSTProductionCorrelation[],
    ibmData: IBMProductionData[],
    gsiData: GSIGeologicalData[],
  ): [ExtractionGap[], ExtractionRecommendation[]] {
    const gaps: ExtractionGap[] = []
    const recommendations: ExtractionRecommendation[] = []

    // Identify data gaps
    const statesWithNoData = summaries.filter((s) => s.total_production_value_crore_inr === 0)
    for (const state of statesWithNoData) {
      gaps.push({
        gap_type: "data_gap",
        mineral_id: "multiple",
        mineral_name: "Multiple Minerals",
        affected_states: [state.state_code],
        gap_severity: "medium",
        estimated_value_crore_inr: 0,
        potential_impact: "Unable to assess state's contribution to national mineral production",
        suggested_action: "Establish data sharing agreement with state geology departments",
        priority_rank: 3,
      })
    }

    // Identify processing gaps
    const extractionOnlyStates = summaries.filter((s) => s.value_chain_position === "extraction")
    for (const state of extractionOnlyStates) {
      gaps.push({
        gap_type: "processing_gap",
        mineral_id: state.mineral_breakdown.map((m) => m.mineral_id).join(","),
        mineral_name: state.mineral_breakdown.map((m) => m.mineral_name).join(", "),
        affected_states: [state.state_code],
        gap_severity: "high",
        estimated_value_crore_inr: state.total_production_value_crore_inr * 0.3,
        potential_impact: "Value addition happening in other states, reducing local economic benefit",
        suggested_action: "Promote investment in mineral processing facilities",
        priority_rank: 2,
      })

      recommendations.push({
        recommendation_type: "capacity_expansion",
        target_states: [state.state_code],
        target_minerals: state.mineral_breakdown.map((m) => m.mineral_id),
        expected_benefit: `Increase local value addition by 30%`,
        estimated_investment_crore_inr: state.total_production_value_crore_inr * 0.5,
        implementation_timeline_months: 24,
        risk_factors: ["Environmental clearances", "Infrastructure availability", "Skilled labor"],
        success_metrics: ["Processing capacity utilization", "Value added per ton", "Local employment"],
        priority: "short_term",
      })
    }

    // Infrastructure recommendations for high-production states
    const highProductionStates = summaries.filter((s) => s.total_production_value_crore_inr > 1000)
    for (const state of highProductionStates) {
      recommendations.push({
        recommendation_type: "infrastructure_investment",
        target_states: [state.state_code],
        target_minerals: state.mineral_breakdown.map((m) => m.mineral_id),
        expected_benefit: `Improve logistics efficiency for ${state.state_name}`,
        estimated_investment_crore_inr: state.total_production_value_crore_inr * 0.1,
        implementation_timeline_months: 36,
        risk_factors: ["Land acquisition", "Environmental impact", "Funding availability"],
        success_metrics: ["Transport cost reduction", "Time to market", "Capacity utilization"],
        priority: "medium_term",
      })
    }

    // Policy recommendations
    recommendations.push({
      recommendation_type: "policy_intervention",
      target_states: extractionOnlyStates.map((s) => s.state_code),
      target_minerals: [],
      expected_benefit: "Standardize mineral extraction reporting across states",
      estimated_investment_crore_inr: 50,
      implementation_timeline_months: 12,
      risk_factors: ["State government cooperation", "Data privacy concerns"],
      success_metrics: ["Data completeness", "Reporting timeliness", "Analysis accuracy"],
      priority: "immediate",
    })

    return [gaps, recommendations]
  }

  /**
   * Get chapter for a mineral ID
   */
  private getChapterForMineral(mineralId: string): string {
    const chapterMappings: Record<string, string> = {
      iron_ore: "26",
      copper_ore: "26",
      lead_ore: "26",
      zinc_ore: "26",
      bauxite: "26",
      manganese_ore: "26",
      coal: "27",
      lignite: "27",
      limestone: "25",
      dolomite: "25",
      gypsum: "25",
    }
    return chapterMappings[mineralId] || "26"
  }

  /**
   * Generate correlation analysis notes
   */
  private generateCorrelationNotes(
    strength: string,
    data: { gst: GSTMineralData[]; ibm: IBMProductionData[] },
  ): string {
    const notes: string[] = []

    if (strength === "strong") {
      notes.push("Strong correlation between GST collections and production data")
      notes.push("High data quality with consistent reporting")
    } else if (strength === "moderate") {
      notes.push("Moderate correlation - data may have gaps or timing mismatches")
      notes.push("Consider additional data sources for verification")
    } else {
      notes.push("Weak correlation - significant data limitations detected")
      notes.push("Recommend improved data collection and reporting")
    }

    if (data.gst.length < 5) {
      notes.push("Limited GST data periods available")
    }
    if (data.ibm.length < 5) {
      notes.push("Limited production records available")
    }

    return notes.join("; ")
  }

  /**
   * Identify challenges for a state
   */
  private identifyChallenges(ibmData: IBMProductionData[], gsiData: GSIGeologicalData[]): string[] {
    const challenges: string[] = []

    const nonWorkingMines = ibmData.filter((d) => d.working_status !== "working")
    if (nonWorkingMines.length > ibmData.length * 0.3 && ibmData.length > 0) {
      challenges.push("Significant number of non-operational mines")
    }

    const areasWithInfrastructure = gsiData.filter((g) => g.infrastructure_availability?.length > 0)
    if (areasWithInfrastructure.length < gsiData.length * 0.5 && gsiData.length > 0) {
      challenges.push("Limited infrastructure in mineral-bearing areas")
    }

    return challenges
  }

  /**
   * Identify opportunities for a state
   */
  private identifyOpportunities(ibmData: IBMProductionData[], gsiData: GSIGeologicalData[]): string[] {
    const opportunities: string[] = []

    const inferredResources = gsiData.filter(
      (g) => g.resource_category === "inferred" || g.resource_category === "indicated",
    )
    if (inferredResources.length > 0) {
      opportunities.push("Significant unexplored potential resources")
    }

    const associatedMinerals = new Set<string>()
    for (const g of gsiData) {
      g.associated_minerals?.forEach((m) => associatedMinerals.add(m))
    }
    if (associatedMinerals.size > 2) {
      opportunities.push("Potential for co-mining of associated minerals")
    }

    const workingMines = ibmData.filter((d) => d.working_status === "working")
    if (workingMines.length > 5) {
      opportunities.push("Established mining ecosystem with operational expertise")
    }

    return opportunities
  }

  /**
   * Get analysis summary for quick overview
   */
  async getAnalysisSummary(): Promise<{
    total_states: number
    total_production_value: number
    top_producing_states: Array<{ state: string; value: number }>
    top_minerals: Array<{ mineral: string; production: number }>
    gst_correlation_score: number
  }> {
    const db = await getDatabase()

    const latestAnalysis = await db
      .collection("state_extraction_analysis")
      .findOne({}, { sort: { created_at: -1 } })

    if (!latestAnalysis) {
      return {
        total_states: 0,
        total_production_value: 0,
        top_producing_states: [],
        top_minerals: [],
        gst_correlation_score: 0,
      }
    }

    const statesAnalyzed = latestAnalysis.states_analyzed || []
    const totalProductionValue = statesAnalyzed.reduce((sum: number, s: any) => sum + s.total_production_value_crore_inr, 0)

    const topProducingStates = statesAnalyzed
      .slice(0, 5)
      .map((s: any) => ({ state: s.state_name, value: s.total_production_value_crore_inr }))

    const mineralMap = new Map<string, number>()
    for (const state of statesAnalyzed) {
      for (const mineral of state.mineral_breakdown || []) {
        const existing = mineralMap.get(mineral.mineral_name) || 0
        mineralMap.set(mineral.mineral_name, existing + mineral.production_value)
      }
    }

    const topMinerals = Array.from(mineralMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([mineral, production]) => ({ mineral, production }))

    const correlations = latestAnalysis.gst_production_correlation || []
    const avgCorrelationScore =
      correlations.length > 0
        ? correlations.reduce((sum: number, c: any) => sum + (c.data_quality_score || 0), 0) / correlations.length
        : 0

    return {
      total_states: statesAnalyzed.length,
      total_production_value: totalProductionValue,
      top_producing_states: topProducingStates,
      top_minerals: topMinerals,
      gst_correlation_score: avgCorrelationScore,
    }
  }
}

export const stateExtractionService = new StateExtractionService()

