import { IngestionService } from "./ingestion"
import { DataProcessingService } from "./data-processing"
import { FeatureStoreService } from "./feature-store"
import { AnalyticsService } from "./analytics"
import { ForecastingService } from "./forecasting"
import { ScenarioEngine } from "./scenario-engine"
import { EpistemicEngine } from "./epistemic-engine"
import { FailureAwareMonitor } from "./failure-aware-monitor"
import { getDatabase } from "../mongodb"
import { RegimeDetectionService } from "./regime-detection"
import { UncertaintyPropagationService } from "./uncertainty-propagation"
import { SupplyChainElasticityService } from "./supply-chain-elasticity"
import { AdversarialTestingService } from "./adversarial-testing"
import { CriticalityScoringService } from "./criticality-scoring"
import { MineralDependencyGraphService } from "./mineral-dependency-graph"
import { ModelDriftSentinelService as ModelDriftSentinel } from "./model-drift-sentinel"
import { AssumptionRegistryService as AssumptionRegistry } from "./assumption-registry"
import { CausalInferenceService } from "./causal-inference"
import { PolicyBackEvaluationService as PolicyBackevaluationService } from "./policy-backevaluation"
import { GlobalBenchmarkingService } from "./global-benchmarking"
import { DownstreamDemandService } from "./downstream-demand"
import { StockpileOptimizationService } from "./stockpile-optimization"
import { DomesticCapacityService } from "./domestic-capacity"
import { GeopoliticalSignalService } from "./geopolitical-signals"
import { AlternativeSourcingService } from "./alternative-sourcing"
import { TradeAnomalyDetectionService } from "./trade-anomaly-detection"
import { PriceVolatilityForecastingService } from "./price-volatility-forecasting"
import { PolicySimulationService } from "./policy-simulation"
import { MultiModalReportingService } from "./multi-modal-reporting"
import { GeopoliticalCascadeService } from "./geopolitical-cascade"
import { StrategicReserveOptimizationService } from "./strategic-reserve-optimization"
import { SupplyChainResilienceService } from "./supply-chain-resilience"

export interface PipelineStatus {
  pipeline_name: string
  status: "running" | "completed" | "failed"
  started_at: Date
  completed_at?: Date
  records_processed?: number
  errors?: string[]
}

export class PipelineOrchestrator {
  private ingestionService = new IngestionService()
  private processingService = new DataProcessingService()
  private featureStore = new FeatureStoreService()
  private analyticsService = new AnalyticsService()
  private forecastingService = new ForecastingService()
  private scenarioEngine = new ScenarioEngine()
  private epistemicEngine = new EpistemicEngine()
  private monitor = new FailureAwareMonitor()
  private regimeDetection = new RegimeDetectionService()
  private uncertaintyPropagation = new UncertaintyPropagationService()
  private elasticityService = new SupplyChainElasticityService()
  private adversarialTesting = new AdversarialTestingService()
  private criticalityScoring = new CriticalityScoringService()
  private dependencyGraph = new MineralDependencyGraphService()
  private driftSentinel = new ModelDriftSentinel()
  private assumptionRegistry = new AssumptionRegistry()
  private causalInference = new CausalInferenceService()
  private policyBackeval = new PolicyBackevaluationService()
  private globalBenchmark = new GlobalBenchmarkingService()
  private downstreamDemand = new DownstreamDemandService()
  private stockpileOpt = new StockpileOptimizationService()
  private domesticCapacity = new DomesticCapacityService()
  private geopoliticalSignals = new GeopoliticalSignalService()
  private alternativeSourcing = new AlternativeSourcingService()
  private anomalyDetection = new TradeAnomalyDetectionService()
  private volatilityForecasting = new PriceVolatilityForecastingService()
  private policySimulation = new PolicySimulationService()
  private reportingService = new MultiModalReportingService()
  private cascadeService = new GeopoliticalCascadeService()
  private reserveService = new StrategicReserveOptimizationService()
  private resilienceService = new SupplyChainResilienceService()

  // PIPELINE 1: Raw Trade Ingestion (Ground Truth)
  async runIngestionPipeline(
    source: "dgcis" | "ibm" | "tradestat",
    records: any[],
    batchId: string,
  ): Promise<PipelineStatus> {
    const status: PipelineStatus = {
      pipeline_name: "RAW_INGESTION",
      status: "running",
      started_at: new Date(),
    }

    try {
      // Invariant: Append-only, no modifications
      const result = await this.ingestionService.ingestDGCISData(records, batchId)

      status.status = "completed"
      status.completed_at = new Date()
      status.records_processed = result.inserted
      status.errors = result.errors.map((e) => e.reason)

      await this.savePipelineStatus(status)
      return status
    } catch (error) {
      status.status = "failed"
      status.completed_at = new Date()
      status.errors = [error instanceof Error ? error.message : "Unknown error"]
      await this.savePipelineStatus(status)
      throw error
    }
  }

  // PIPELINE 2: Semantic Mineral Resolution
  async runSemanticResolutionPipeline(startDate: Date, endDate: Date): Promise<PipelineStatus> {
    const status: PipelineStatus = {
      pipeline_name: "SEMANTIC_RESOLUTION",
      status: "running",
      started_at: new Date(),
    }

    try {
      const db = await getDatabase()

      // Process all raw trade records through mineral knowledge graph
      const rawRecords = await db
        .collection("trade_data")
        .find({
          date: { $gte: startDate, $lte: endDate },
          semantic_resolved: { $ne: true },
        })
        .toArray()

      let processed = 0
      for (const record of rawRecords) {
        // Temporal resolution using interval tree lookup
        const mineral = await this.ingestionService["mineralService"].getMineralByHSCode(record.hs_code, record.date)

        if (mineral) {
          await db.collection("trade_data").updateOne(
            { _id: record._id },
            {
              $set: {
                mineral_id: mineral._id,
                semantic_resolved: true,
                resolved_at: new Date(),
              },
            },
          )
          processed++
        }
      }

      status.status = "completed"
      status.completed_at = new Date()
      status.records_processed = processed

      await this.savePipelineStatus(status)
      return status
    } catch (error) {
      status.status = "failed"
      status.errors = [error instanceof Error ? error.message : "Unknown error"]
      await this.savePipelineStatus(status)
      throw error
    }
  }

  // PIPELINE 3: Normalization & Canonicalization
  async runNormalizationPipeline(mineralId: string): Promise<PipelineStatus> {
    const status: PipelineStatus = {
      pipeline_name: "NORMALIZATION",
      status: "running",
      started_at: new Date(),
    }

    try {
      // Unit normalization
      const normalizedUnits = await this.processingService.normalizeUnits(mineralId, "MT")

      // Currency normalization (handled in ingestion)
      // Outlier detection and flagging
      const db = await getDatabase()
      const records = await db.collection("trade_data").find({ mineral_id: mineralId }).toArray()

      const values = records.map((r) => r.value_usd / r.quantity).filter((v) => v > 0)
      const q1 = this.percentile(values, 0.25)
      const q3 = this.percentile(values, 0.75)
      const iqr = q3 - q1
      const lowerBound = q1 - 1.5 * iqr
      const upperBound = q3 + 1.5 * iqr

      let flagged = 0
      for (const record of records) {
        const unitPrice = record.value_usd / record.quantity
        if (unitPrice < lowerBound || unitPrice > upperBound) {
          await db.collection("trade_data").updateOne(
            { _id: record._id },
            {
              $set: { outlier_flagged: true },
            },
          )
          flagged++
        }
      }

      status.status = "completed"
      status.completed_at = new Date()
      status.records_processed = normalizedUnits + flagged

      await this.savePipelineStatus(status)
      return status
    } catch (error) {
      status.status = "failed"
      status.errors = [error instanceof Error ? error.message : "Unknown error"]
      await this.savePipelineStatus(status)
      throw error
    }
  }

  // PIPELINE 4: Feature Engineering
  async runFeatureEngineeringPipeline(mineralId: string): Promise<PipelineStatus> {
    const status: PipelineStatus = {
      pipeline_name: "FEATURE_ENGINEERING",
      status: "running",
      started_at: new Date(),
    }

    try {
      // Generate all feature families
      const features = await this.featureStore.generateFeatures(mineralId)

      status.status = "completed"
      status.completed_at = new Date()
      status.records_processed = features.length

      await this.savePipelineStatus(status)
      return status
    } catch (error) {
      status.status = "failed"
      status.errors = [error instanceof Error ? error.message : "Unknown error"]
      await this.savePipelineStatus(status)
      throw error
    }
  }

  // PIPELINE 5: Analytics & Statistics (Truth Filtering)
  async runAnalyticsPipeline(mineralId: string): Promise<PipelineStatus> {
    const status: PipelineStatus = {
      pipeline_name: "ANALYTICS_STATISTICS",
      status: "running",
      started_at: new Date(),
    }

    try {
      // Mann-Kendall trend test
      const trendTest = await this.analyticsService.performMannKendallTest(mineralId, "import")

      // Store with epistemic metadata
      const metadata = this.epistemicEngine.createEpistemicMetadata(
        "derived",
        "analytics_pipeline",
        "mann_kendall_test",
        0.95,
        ["Time series data is complete", "No structural breaks detected"],
        ["Test assumes monotonic trends"],
      )

      const db = await getDatabase()
      await db.collection("statistical_artifacts").insertOne({
        mineral_id: mineralId,
        test_type: "mann_kendall",
        result: trendTest,
        epistemic_metadata: metadata,
        created_at: new Date(),
      })

      status.status = "completed"
      status.completed_at = new Date()

      await this.savePipelineStatus(status)
      return status
    } catch (error) {
      status.status = "failed"
      status.errors = [error instanceof Error ? error.message : "Unknown error"]
      await this.savePipelineStatus(status)
      throw error
    }
  }

  // PIPELINE 6: Forecasting
  async runForecastingPipeline(mineralId: string, horizonMonths: number): Promise<PipelineStatus> {
    const status: PipelineStatus = {
      pipeline_name: "FORECASTING",
      status: "running",
      started_at: new Date(),
    }

    try {
      // Check data quality first (failure-aware)
      const quality = await this.epistemicEngine.assessDataQuality("trade_data", {
        start: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
        end: new Date(),
      })

      if (quality.overall_score < 0.7) {
        throw new Error(`Data quality too low for forecasting: ${quality.overall_score}`)
      }

      // Generate forecast with full traceability
      const forecast = await this.forecastingService.generateForecast(mineralId, horizonMonths)

      // Track decision
      await this.epistemicEngine.trackDecision({
        decision_id: `forecast_${mineralId}_${Date.now()}`,
        decision_type: "forecast",
        timestamp: new Date(),
        data_sources: [
          {
            collection: "trade_data",
            query: { mineral_id: mineralId },
            record_count: 0,
            date_range: {
              start: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
              end: new Date(),
            },
          },
        ],
        assumptions: [
          {
            assumption: "Historical patterns continue",
            justification: "No structural breaks detected",
            confidence: 0.8,
          },
        ],
        models_used: [
          {
            model_name: forecast.model_type,
            model_version: forecast.model_version,
            parameters: forecast.parameters,
          },
        ],
        time_scope: {
          analysis_period: {
            start: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
            end: new Date(),
          },
          projection_period: {
            start: new Date(),
            end: new Date(Date.now() + horizonMonths * 30 * 24 * 60 * 60 * 1000),
          },
        },
        result: forecast,
        confidence_metrics: {
          overall_confidence: forecast.confidence,
          uncertainty_sources: ["model uncertainty", "data quality", "external shocks"],
        },
      })

      status.status = "completed"
      status.completed_at = new Date()

      await this.savePipelineStatus(status)
      return status
    } catch (error) {
      status.status = "failed"
      status.errors = [error instanceof Error ? error.message : "Unknown error"]
      await this.savePipelineStatus(status)
      throw error
    }
  }

  // PIPELINE 7: Scenario & Policy Simulation
  async runScenarioPipeline(scenarioConfig: any): Promise<PipelineStatus> {
    const status: PipelineStatus = {
      pipeline_name: "SCENARIO_SIMULATION",
      status: "running",
      started_at: new Date(),
    }

    try {
      const result = await this.scenarioEngine.runScenario(scenarioConfig)

      // Track with full decision traceability
      await this.epistemicEngine.trackDecision({
        decision_id: result.scenario_id,
        decision_type: "policy_simulation",
        timestamp: new Date(),
        data_sources: [
          {
            collection: "forecasts",
            query: { mineral_id: scenarioConfig.mineral_id },
            record_count: 1,
            date_range: { start: new Date(), end: new Date() },
          },
        ],
        assumptions: [
          {
            assumption: scenarioConfig.policy_change,
            justification: "Policy scenario input",
            confidence: 1.0,
          },
        ],
        models_used: [
          {
            model_name: "scenario_engine",
            model_version: "1.0",
            parameters: scenarioConfig,
          },
        ],
        time_scope: {
          analysis_period: { start: new Date(), end: new Date() },
        },
        result,
        confidence_metrics: {
          overall_confidence: result.confidence,
          uncertainty_sources: ["policy effectiveness", "market response", "external factors"],
        },
      })

      status.status = "completed"
      status.completed_at = new Date()

      await this.savePipelineStatus(status)
      return status
    } catch (error) {
      status.status = "failed"
      status.errors = [error instanceof Error ? error.message : "Unknown error"]
      await this.savePipelineStatus(status)
      throw error
    }
  }

  async runEnhancedForecastingPipeline(mineralId: string, horizonMonths: number): Promise<PipelineStatus> {
    const status: PipelineStatus = {
      pipeline_name: "ENHANCED_FORECASTING",
      status: "running",
      started_at: new Date(),
    }

    try {
      // Step 1: Detect regime shifts
      const endDate = new Date()
      const startDate = new Date()
      startDate.setFullYear(endDate.getFullYear() - 3)

      const regimes = await this.regimeDetection.detectRegimeShifts(mineralId, startDate, endDate)

      // Step 2: Generate forecast with uncertainty propagation
      const forecast = await this.forecastingService.generateForecast(mineralId, new Date(Date.now() + horizonMonths * 30 * 24 * 60 * 60 * 1000))

      // Step 3: Prepare inputs for uncertainty propagation
      const baseValue = (forecast as any).predicted_import_value || (forecast as any).predicted_import_volume || 0
      const confLower = (forecast as any).confidence_lower ?? (forecast as any).lower
      const confUpper = (forecast as any).confidence_upper ?? (forecast as any).upper
      const baseStdDev = typeof confLower === "number" && typeof confUpper === "number" ? Math.max(1, (confUpper - confLower) / 4) : Math.max(1, Math.abs(baseValue) * 0.1)

      const transformations: Array<{ type: string; params: any }> = []

      // If regime is volatile or structural_break, add shock/growth transforms
      if (regimes?.current_regime) {
        const rr = regimes.current_regime as any
        if (rr.regime_type === "volatile") {
          transformations.push({ type: "growth", params: { rate: (rr.confidence || 0) * 0.1 } })
        }
        if (rr.regime_type === "structural_break") {
          transformations.push({ type: "shock", params: { impact: Math.min(0.5, (rr.confidence || 0) * 0.5) } })
        }
      }

      // Add transforms from change points (if any) as shocks
      if (Array.isArray(regimes?.change_points) && regimes.change_points.length > 0) {
        for (const cp of regimes.change_points) {
          transformations.push({ type: "shock", params: { impact: Math.min(0.4, cp.probability * 0.3) } })
        }
      }

      // Step 4: Propagate uncertainty through forecast
      const uncertaintyResult = await this.uncertaintyPropagation.propagateUncertainty(
        mineralId,
        baseValue,
        baseStdDev,
        transformations,
      )

      // Step 4: Monitor for model drift (non-fatal)
      try {
        await this.driftSentinel.monitorDrift(mineralId, forecast.model_type)
      } catch (err) {
        console.error(`[v0] Failed to monitor drift for ${mineralId} ${forecast.model_type}:`, err)
      }

      status.status = "completed"
      status.completed_at = new Date()
      status.records_processed = forecast.predictions?.length || 0

      await this.savePipelineStatus(status)
      return status
    } catch (error) {
      status.status = "failed"
      status.errors = [error instanceof Error ? error.message : "Unknown error"]
      await this.savePipelineStatus(status)
      throw error
    }
  }

  async runComprehensiveRiskPipeline(mineralId: string): Promise<PipelineStatus> {
    const status: PipelineStatus = {
      pipeline_name: "COMPREHENSIVE_RISK",
      status: "running",
      started_at: new Date(),
    }

    try {
      // Step 1: Calculate supply chain elasticity (non-fatal)
      let elasticity = null
      try {
        elasticity = await this.elasticityService.calculateElasticity(mineralId)
      } catch (err) {
        console.error(`[v0] Failed to calculate elasticity for ${mineralId}:`, err)
        elasticity = { mineral_id: mineralId, total_flexibility_score: 0, critical_dependencies: [] }
      }

      // Step 2: Generate criticality score
      const criticality = await this.criticalityScoring.calculateCriticalityScore(mineralId)

      // Step 3: Build dependency graph
      const depGraph = await this.dependencyGraph.buildDependencyGraph(mineralId)

      // Step 4: Run adversarial testing
      const adversarialResults = await this.adversarialTesting.runAdversarialTests(mineralId)

      // Step 5: Integrate geopolitical signals (non-fatal)
      let geoSignals = null
      try {
        geoSignals = await this.geopoliticalSignals.fetchGeopoliticalSignals(mineralId)
      } catch (err) {
        console.error(`[v0] Failed to fetch geopolitical signals for ${mineralId}:`, err)
        geoSignals = { events: [] }
      }

      status.status = "completed"
      status.completed_at = new Date()

      await this.savePipelineStatus(status)
      return status
    } catch (error) {
      status.status = "failed"
      status.errors = [error instanceof Error ? error.message : "Unknown error"]
      await this.savePipelineStatus(status)
      throw error
    }
  }

  async runPolicyAnalysisPipeline(mineralId: string, policyOptions: any[]): Promise<PipelineStatus> {
    const status: PipelineStatus = {
      pipeline_name: "POLICY_ANALYSIS",
      status: "running",
      started_at: new Date(),
    }

    try {
      // Step 1: Run causal inference analysis
      const causalAnalysis = await this.causalInference.analyzeCausalEffects(mineralId, "import_volume", [
        "price",
        "gdp_growth",
        "policy_intervention",
      ])

      // Step 2: Simulate each policy option
      const simulations = await this.policySimulation.compareMultiplePolicies(mineralId, policyOptions)

      // Step 3: Backtest historical policies
      const backtestResults = await this.policyBackeval.backtestPolicy(mineralId, {
        policy_name: "Previous Tariff Policy",
        implementation_date: new Date("2020-01-01"),
        parameters: { tariff_rate: 0.1 },
      })

      // Step 4: Register assumptions
      for (const sim of simulations) {
        await this.assumptionRegistry.registerAssumption({
          assumption_id: `policy_${sim.policy_id}`,
          assumption_text: `Policy ${sim.policy_id} will achieve projected impacts`,
          domain: "policy_simulation",
          type: "model",
          confidence: 0.7,
          dependencies: [],
          sensitivity_analysis: null,
          invalidation_triggers: ["data_quality_drop", "regime_shift"],
          created_at: new Date(),
          last_validated: new Date(),
        })
      }

      status.status = "completed"
      status.completed_at = new Date()
      status.records_processed = simulations.length

      await this.savePipelineStatus(status)
      return status
    } catch (error) {
      status.status = "failed"
      status.errors = [error instanceof Error ? error.message : "Unknown error"]
      await this.savePipelineStatus(status)
      throw error
    }
  }

  async runHorizontalIntegrationPipeline(mineralId: string): Promise<PipelineStatus> {
    const status: PipelineStatus = {
      pipeline_name: "HORIZONTAL_INTEGRATION",
      status: "running",
      started_at: new Date(),
    }

    try {
      // Step 1: Global benchmarking (non-fatal)
      let benchmark: any = null
      try {
        benchmark = await this.globalBenchmark.benchmarkAgainstGlobal(mineralId)
      } catch (err) {
        console.error(`[v0] Failed to compute global benchmark for ${mineralId}:`, err)
        benchmark = {
          global_rank: 0,
          volume_comparison: 1,
          price_position: "Neutral",
          comparison: { india_metrics: null, peer_countries: [], gaps: [], strengths: [], weaknesses: [], created_at: new Date() },
        }
      }

      // Step 2: Downstream demand analysis
      const demandAnalysis = await this.downstreamDemand.analyzeDownstreamDemand(mineralId)

      // Step 3: Domestic capacity assessment
      const capacityAssessment = await this.domesticCapacity.assessDomesticCapacity(mineralId)

      // Step 4: Alternative sourcing analysis
      const db = await getDatabase()
      const trades = await db
        .collection("trade_data")
        .find({ mineral_id: mineralId })
        .sort({ date: -1 })
        .limit(12)
        .toArray()

      const countryShares: Record<string, number> = {}
      const totalValue = trades.reduce((sum, t) => sum + t.value_usd, 0)
      trades.forEach((t) => {
        if (!countryShares[t.partner_country]) countryShares[t.partner_country] = 0
        countryShares[t.partner_country] += t.value_usd
      })

      const currentSuppliers = Object.entries(countryShares).map(([country, value]) => ({
        country,
        share: value / totalValue,
      }))

      const sourcing = await this.alternativeSourcing.analyzeAlternativeSources(mineralId, currentSuppliers)

      // Step 5: Stockpile optimization
      const stockpile = await this.stockpileOpt.optimizeStockpile(mineralId, demandAnalysis.total_demand, 0.3)

      // Step 6: Detect trade anomalies
      const endDate = new Date()
      const startDate = new Date()
      startDate.setMonth(endDate.getMonth() - 12)
      const anomalies = await this.anomalyDetection.detectAnomalies(mineralId, startDate, endDate)

      // Step 7: Price volatility forecasting
      const volForecast = await this.volatilityForecasting.forecastVolatility(mineralId)

      status.status = "completed"
      status.completed_at = new Date()
      status.records_processed = 7 // 7 major analyses completed

      await this.savePipelineStatus(status)
      return status
    } catch (error) {
      status.status = "failed"
      status.errors = [error instanceof Error ? error.message : "Unknown error"]
      await this.savePipelineStatus(status)
      throw error
    }
  }

  async runReportGenerationPipeline(
    mineralId: string,
    reportType:
      | "strategic_brief"
      | "technical_analysis"
      | "policy_memo"
      | "parliamentary_brief"
      | "executive_dashboard",
    targetAudience: "policymaker" | "analyst" | "executive" | "technical",
  ): Promise<PipelineStatus> {
    const status: PipelineStatus = {
      pipeline_name: "REPORT_GENERATION",
      status: "running",
      started_at: new Date(),
    }

    try {
      const report = await this.reportingService.generatePolicyReport(mineralId, reportType, targetAudience)

      status.status = "completed"
      status.completed_at = new Date()
      status.records_processed = report.sections.length

      await this.savePipelineStatus(status)
      return status
    } catch (error) {
      status.status = "failed"
      status.errors = [error instanceof Error ? error.message : "Unknown error"]
      await this.savePipelineStatus(status)
      throw error
    }
  }

  async runMasterPipeline(mineralId: string): Promise<Record<string, PipelineStatus>> {
    const results: Record<string, PipelineStatus> = {}

    try {
      // Pipeline 1-4: Data ingestion through feature engineering
      results.featureEngineering = await this.runFeatureEngineeringPipeline(mineralId)

      // Pipeline 5: Analytics
      results.analytics = await this.runAnalyticsPipeline(mineralId)

      // Pipeline 8: Enhanced forecasting
      results.enhancedForecasting = await this.runEnhancedForecastingPipeline(mineralId, 12)

      // Pipeline 9: Comprehensive risk
      results.comprehensiveRisk = await this.runComprehensiveRiskPipeline(mineralId)

      // Pipeline 11: Horizontal integration
      results.horizontalIntegration = await this.runHorizontalIntegrationPipeline(mineralId)

      // Pipeline 12: Advanced ministry features
      results.advancedMinistry = await this.runAdvancedMinistryPipeline(mineralId)

      return results
    } catch (error) {
      console.error("Master pipeline failed:", error)
      throw error
    }
  }

  private async savePipelineStatus(status: PipelineStatus): Promise<void> {
    const db = await getDatabase()
    await db.collection<PipelineStatus>("pipeline_executions").insertOne(status)
  }

  private percentile(arr: number[], p: number): number {
    const sorted = [...arr].sort((a, b) => a - b)
    const index = (sorted.length - 1) * p
    const lower = Math.floor(index)
    const upper = Math.ceil(index)
    const weight = index % 1

    return sorted[lower] * (1 - weight) + sorted[upper] * weight
  }

  private async getTopSuppliers(
    mineralId: string,
    limit: number,
  ): Promise<Array<{ country: string; quantity: number }>> {
    const db = await getDatabase()

    const trades = await db
      .collection("trade_data")
      .aggregate([
        { $match: { mineral_id: mineralId, trade_type: "import" } },
        { $group: { _id: "$partner_country", totalQuantity: { $sum: "$quantity" } } },
        { $sort: { totalQuantity: -1 } },
        { $limit: limit },
        { $project: { country: "$_id", quantity: "$totalQuantity" } },
      ])
      .toArray()

    return trades as any
  }

  // PIPELINE 12: Advanced Ministry Features
  async runAdvancedMinistryPipeline(mineralId: string): Promise<PipelineStatus> {
    const status: PipelineStatus = {
      pipeline_name: "ADVANCED_MINISTRY_FEATURES",
      status: "running",
      started_at: new Date(),
    }

    try {
      // Step 1: Assess supply chain resilience
      const resilience = await this.resilienceService.assessSupplyChainResilience(mineralId)

      // Step 2: Optimize strategic reserves
      const reserves = await this.reserveService.optimizeReserveStrategy(mineralId)

      // Step 3: Analyze potential geopolitical cascades from key suppliers
      const tradeData = await this.getTopSuppliers(mineralId, 3)
      const cascades = []

      for (const supplier of tradeData) {
        const cascade = await this.cascadeService.analyzeGeopoliticalCascade(supplier.country, "sanctions", 50, [
          mineralId,
        ])
        cascades.push(cascade)
      }

      status.status = "completed"
      status.completed_at = new Date()
      status.records_processed = 3 // resilience + reserves + cascades

      await this.savePipelineStatus(status)
      return status
    } catch (error) {
      status.status = "failed"
      status.completed_at = new Date()
      status.errors = [error instanceof Error ? error.message : "Unknown error"]
      await this.savePipelineStatus(status)
      throw error
    }
  }
}
