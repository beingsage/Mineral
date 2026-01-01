"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Loader2, AlertTriangle, TrendingUp, Target, Network, Zap, BarChart3, Lightbulb } from "lucide-react"

interface AdvancedAnalyticsTabProps {
  mineralId: string
  mineralName: string
}

export function AdvancedAnalyticsTab({ mineralId, mineralName }: AdvancedAnalyticsTabProps) {
  const [loading, setLoading] = useState(false)
  const [regimeData, setRegimeData] = useState<any>(null)
  const [criticalityScore, setCriticalityScore] = useState<any>(null)
  const [dependencyGraph, setDependencyGraph] = useState<any>(null)
  const [adversarialResults, setAdversarialResults] = useState<any>(null)
  const [causalAnalysis, setCausalAnalysis] = useState<any>(null)
  const [policyBacktest, setPolicyBacktest] = useState<any>(null)
  const [benchmark, setBenchmark] = useState<any>(null)
  const [downstreamDemand, setDownstreamDemand] = useState<any>(null)
  const [stockpileOpt, setStockpileOpt] = useState<any>(null)
  const [domesticCapacity, setDomesticCapacity] = useState<any>(null)
  const [alternativeSourcing, setAlternativeSourcing] = useState<any>(null)
  const [anomalyReport, setAnomalyReport] = useState<any>(null)
  const [volatilityForecast, setVolatilityForecast] = useState<any>(null)
  const [policySimulation, setPolicySimulation] = useState<any>(null)

  const detectRegimes = async () => {
    setLoading(true)
    try {
      const endDate = new Date()
      const startDate = new Date()
      startDate.setFullYear(endDate.getFullYear() - 3)

      const response = await fetch(
        `/api/regime-detection/${mineralId}?startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`,
      )
      if (response.ok) {
        const data = await response.json()
        setRegimeData(data.result)
      }
    } catch (error) {
      console.error("Failed to detect regimes:", error)
    } finally {
      setLoading(false)
    }
  }

  const calculateCriticality = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/criticality-score/${mineralId}`, { method: "POST" })
      if (response.ok) {
        const data = await response.json()
        setCriticalityScore(data.score)
      }
    } catch (error) {
      console.error("Failed to calculate criticality:", error)
    } finally {
      setLoading(false)
    }
  }

  const buildDependencyGraph = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/dependency-graph/${mineralId}`)
      if (response.ok) {
        const data = await response.json()
        setDependencyGraph(data.graph)
      }
    } catch (error) {
      console.error("Failed to build dependency graph:", error)
    } finally {
      setLoading(false)
    }
  }

  const runAdversarialTests = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/adversarial-testing/${mineralId}`, { method: "POST" })
      if (response.ok) {
        const data = await response.json()
        setAdversarialResults(data.results)
      }
    } catch (error) {
      console.error("Failed to run adversarial tests:", error)
    } finally {
      setLoading(false)
    }
  }

  const analyzeCausal = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/causal-inference/${mineralId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outcome: "import_volume",
          treatments: ["price", "gdp_growth", "policy_intervention"],
        }),
      })
      if (response.ok) {
        const data = await response.json()
        setCausalAnalysis(data.result)
      }
    } catch (error) {
      console.error("Failed to analyze causal effects:", error)
    } finally {
      setLoading(false)
    }
  }

  const runMasterPipeline = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/master-pipeline/${mineralId}`, { method: "POST" })
      if (response.ok) {
        const data = await response.json()
        alert("Master pipeline completed successfully!")
        // Refresh all data
        await Promise.all([detectRegimes(), calculateCriticality(), buildDependencyGraph()])
      }
    } catch (error) {
      console.error("Failed to run master pipeline:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Advanced Analytics & Intelligence</h2>
          <p className="text-sm text-muted-foreground">
            Deep analytical features for comprehensive mineral intelligence
          </p>
        </div>
        <Button onClick={runMasterPipeline} disabled={loading} size="lg">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <Zap className="mr-2 h-4 w-4" />
          Run Master Pipeline
        </Button>
      </div>

      <Tabs defaultValue="vertical" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="vertical">Vertical Features</TabsTrigger>
          <TabsTrigger value="horizontal">Horizontal Features</TabsTrigger>
          <TabsTrigger value="policy">Policy & Reporting</TabsTrigger>
        </TabsList>

        <TabsContent value="vertical" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Regime Detection
                </CardTitle>
                <CardDescription>Detect structural breaks and regime shifts in trade patterns</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={detectRegimes} disabled={loading} className="w-full">
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Detect Regime Shifts
                </Button>
                {regimeData && (
                  <div className="space-y-2 rounded-lg border p-4">
                    <div className="flex justify-between">
                      <span className="font-medium">Current Regime:</span>
                      <Badge>{regimeData.current_regime?.regime_type ?? "Unknown"}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Volatility:</span>
                      <span className="text-sm font-medium">{regimeData.current_regime?.volatility?.toFixed(3) ?? "N/A"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Regime Shifts Detected:</span>
                      <span className="text-sm font-medium">{regimeData.regime_shifts?.length ?? 0}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Criticality Scoring
                </CardTitle>
                <CardDescription>Multi-dimensional national security criticality assessment</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={calculateCriticality} disabled={loading} className="w-full">
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Calculate Criticality Score
                </Button>
                {criticalityScore && (
                  <div className="space-y-2 rounded-lg border p-4">
                    <div className="flex justify-between">
                      <span className="font-medium">Overall Score:</span>
                      <Badge variant={criticalityScore.overall_score > 70 ? "destructive" : "default"}>
                        {criticalityScore.overall_score?.toFixed(1) ?? "N/A"}
                      </Badge>
                    </div>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span>Economic Impact:</span>
                        <span>{criticalityScore.economic_impact?.toFixed(1) ?? "N/A"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Supply Risk:</span>
                        <span>{criticalityScore.supply_risk?.toFixed(1) ?? "N/A"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Strategic Value:</span>
                        <span>{criticalityScore.strategic_value?.toFixed(1) ?? "N/A"}</span>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Network className="h-5 w-5" />
                  Dependency Graph
                </CardTitle>
                <CardDescription>Analyze mineral-sector-technology dependencies</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={buildDependencyGraph} disabled={loading} className="w-full">
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Build Dependency Graph
                </Button>
                {dependencyGraph && (
                  <div className="space-y-2 rounded-lg border p-4">
                    <div className="flex justify-between">
                      <span className="font-medium">Total Nodes:</span>
                      <span>{dependencyGraph.nodes.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Total Edges:</span>
                      <span>{dependencyGraph.edges.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Critical Path Length:</span>
                      <span>{dependencyGraph.critical_path_length}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  Adversarial Testing
                </CardTitle>
                <CardDescription>Test model robustness against edge cases</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={runAdversarialTests} disabled={loading} className="w-full">
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Run Adversarial Tests
                </Button>
                {adversarialResults && (
                  <div className="space-y-2 rounded-lg border p-4">
                    <div className="flex justify-between">
                      <span className="font-medium">Tests Passed:</span>
                      <Badge
                        variant={
                          adversarialResults.tests_passed < adversarialResults.total_tests ? "destructive" : "default"
                        }
                      >
                        {adversarialResults.tests_passed}/{adversarialResults.total_tests}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Robustness Score:</span>
                      <span>{(adversarialResults.robustness_score * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Causal Inference Analysis</CardTitle>
              <CardDescription>Identify causal relationships between variables</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button onClick={analyzeCausal} disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Analyze Causal Effects
              </Button>
              {causalAnalysis && (
                <div className="space-y-2">
                  {causalAnalysis.treatment_effects.map((effect: any, idx: number) => (
                    <div key={idx} className="rounded-lg border p-3">
                      <div className="flex justify-between">
                        <span className="font-medium">{effect.treatment}</span>
                        <Badge variant={Math.abs(effect.effect_size) > 0.5 ? "default" : "secondary"}>
                          Effect: {effect.effect_size.toFixed(3)}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Confidence: {(effect.confidence * 100).toFixed(1)}%
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="horizontal" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Global Benchmarking
                </CardTitle>
                <CardDescription>Compare performance against international standards</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={async () => {
                    setLoading(true)
                    try {
                      const response = await fetch(`/api/global-benchmark/${mineralId}`)
                      if (response.ok) {
                        const data = await response.json()
                        setBenchmark(data.benchmark)
                      }
                    } catch (error) {
                      console.error("Failed to fetch benchmark:", error)
                    } finally {
                      setLoading(false)
                    }
                  }}
                  disabled={loading}
                  className="w-full"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Run Global Benchmark
                </Button>
                {benchmark && (
                  <div className="space-y-2 rounded-lg border p-4">
                    <div className="flex justify-between">
                      <span className="font-medium">Global Rank:</span>
                      <Badge>{benchmark.global_rank}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Import Volume vs Global Avg:</span>
                      <span className="text-sm font-medium">{(benchmark.volume_comparison * 100).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Price Position:</span>
                      <span className="text-sm font-medium">{benchmark.price_position}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Downstream Demand
                </CardTitle>
                <CardDescription>Multi-sector demand aggregation</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={async () => {
                    setLoading(true)
                    try {
                      const response = await fetch(`/api/downstream-demand/${mineralId}`)
                      if (response.ok) {
                        const data = await response.json()
                        setDownstreamDemand(data.demand)
                      }
                    } catch (error) {
                      console.error("Failed to fetch downstream demand:", error)
                    } finally {
                      setLoading(false)
                    }
                  }}
                  disabled={loading}
                  className="w-full"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Analyze Downstream Demand
                </Button>
                {downstreamDemand && (
                  <div className="space-y-2 rounded-lg border p-4">
                    <div className="text-sm font-medium">Top Sectors:</div>
                    {downstreamDemand.top_sectors.map((sector: any, idx: number) => (
                      <div key={idx} className="flex justify-between text-sm">
                        <span>{sector.sector}</span>
                        <span>{(sector.demand_share * 100).toFixed(1)}%</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Stockpile Optimization
                </CardTitle>
                <CardDescription>Dynamic inventory optimization</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={async () => {
                    setLoading(true)
                    try {
                      const response = await fetch(`/api/stockpile-optimization/${mineralId}`, { method: "POST" })
                      if (response.ok) {
                        const data = await response.json()
                        setStockpileOpt(data.optimization)
                      }
                    } catch (error) {
                      console.error("Failed to optimize stockpile:", error)
                    } finally {
                      setLoading(false)
                    }
                  }}
                  disabled={loading}
                  className="w-full"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Optimize Stockpile
                </Button>
                {stockpileOpt && (
                  <div className="space-y-2 rounded-lg border p-4">
                    <div className="flex justify-between">
                      <span className="font-medium">Recommended Level:</span>
                      <span>{stockpileOpt.optimal_level.toFixed(0)} units</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Current Level:</span>
                      <span>{stockpileOpt.current_level.toFixed(0)} units</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Annual Cost:</span>
                      <span>${stockpileOpt.annual_cost.toFixed(0)}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5" />
                  Domestic Capacity
                </CardTitle>
                <CardDescription>Production capacity assessment</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={async () => {
                    setLoading(true)
                    try {
                      const response = await fetch(`/api/domestic-capacity/${mineralId}`)
                      if (response.ok) {
                        const data = await response.json()
                        setDomesticCapacity(data.capacity)
                      }
                    } catch (error) {
                      console.error("Failed to fetch domestic capacity:", error)
                    } finally {
                      setLoading(false)
                    }
                  }}
                  disabled={loading}
                  className="w-full"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Assess Capacity
                </Button>
                {domesticCapacity && (
                  <div className="space-y-2 rounded-lg border p-4">
                    <div className="flex justify-between">
                      <span className="font-medium">Current Capacity:</span>
                      <span>{domesticCapacity.current_capacity.toFixed(0)} units</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Utilization Rate:</span>
                      <span>{(domesticCapacity.utilization_rate * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="policy" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  Geopolitical Signals
                </CardTitle>
                <CardDescription>External geopolitical risk assessment</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={async () => {
                    setLoading(true)
                    try {
                      const response = await fetch(`/api/geopolitical-signals/${mineralId}`)
                      if (response.ok) {
                        const data = await response.json()
                        // Display geopolitical data
                        alert("Geopolitical assessment complete. Check console.")
                      }
                    } catch (error) {
                      console.error("Failed to assess geopolitical risk:", error)
                    } finally {
                      setLoading(false)
                    }
                  }}
                  disabled={loading}
                  className="w-full"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Assess Geopolitical Risk
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Network className="h-5 w-5" />
                  Alternative Sourcing
                </CardTitle>
                <CardDescription>Supply diversification recommendations</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={async () => {
                    setLoading(true)
                    try {
                      const response = await fetch(`/api/alternative-sourcing/${mineralId}`)
                      if (response.ok) {
                        const data = await response.json()
                        setAlternativeSourcing(data.alternatives)
                      }
                    } catch (error) {
                      console.error("Failed to fetch alternatives:", error)
                    } finally {
                      setLoading(false)
                    }
                  }}
                  disabled={loading}
                  className="w-full"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Find Alternatives
                </Button>
                {alternativeSourcing && (
                  <div className="space-y-2 rounded-lg border p-4">
                    {alternativeSourcing.alternatives.map((alt: any, idx: number) => (
                      <div key={idx} className="text-sm">
                        <div className="font-medium">{alt.source_country}</div>
                        <div className="text-muted-foreground">Feasibility: {(alt.feasibility * 100).toFixed(0)}%</div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  Trade Anomalies
                </CardTitle>
                <CardDescription>Detect unusual trade patterns</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={async () => {
                    setLoading(true)
                    try {
                      const response = await fetch(`/api/trade-anomaly-detection/${mineralId}`)
                      if (response.ok) {
                        const data = await response.json()
                        setAnomalyReport(data.report)
                      }
                    } catch (error) {
                      console.error("Failed to detect anomalies:", error)
                    } finally {
                      setLoading(false)
                    }
                  }}
                  disabled={loading}
                  className="w-full"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Detect Anomalies
                </Button>
                {anomalyReport && (
                  <div className="space-y-2 rounded-lg border p-4">
                    <div className="flex justify-between">
                      <span className="font-medium">Total Anomalies:</span>
                      <Badge>{anomalyReport.total_anomalies}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Critical Count:</span>
                      <span>{anomalyReport.critical_count}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Price Volatility
                </CardTitle>
                <CardDescription>GARCH-based volatility forecasting</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={async () => {
                    setLoading(true)
                    try {
                      const response = await fetch(`/api/price-volatility-forecasting/${mineralId}`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ forecastPeriods: 12 }),
                      })
                      if (response.ok) {
                        const data = await response.json()
                        setVolatilityForecast(data.forecast)
                      }
                    } catch (error) {
                      console.error("Failed to forecast volatility:", error)
                    } finally {
                      setLoading(false)
                    }
                  }}
                  disabled={loading}
                  className="w-full"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Forecast Volatility
                </Button>
                {volatilityForecast && (
                  <div className="space-y-2 rounded-lg border p-4">
                    <div className="flex justify-between">
                      <span className="font-medium">Current Volatility:</span>
                      <span>{(volatilityForecast.current_volatility * 100).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Forecasted (12M):</span>
                      <span>{(volatilityForecast.forecasted_volatility * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5" />
                  Policy Simulation
                </CardTitle>
                <CardDescription>Model policy intervention impacts</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={async () => {
                    setLoading(true)
                    try {
                      const response = await fetch(`/api/policy-simulation/${mineralId}`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          policyType: "tariff",
                          targetValue: 25,
                        }),
                      })
                      if (response.ok) {
                        const data = await response.json()
                        setPolicySimulation(data.simulation)
                      }
                    } catch (error) {
                      console.error("Failed to simulate policy:", error)
                    } finally {
                      setLoading(false)
                    }
                  }}
                  disabled={loading}
                  className="w-full"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Run Policy Simulation
                </Button>
                {policySimulation && (
                  <div className="space-y-2 rounded-lg border p-4">
                    <div className="flex justify-between">
                      <span className="font-medium">Import Impact:</span>
                      <span>{(policySimulation.import_value_change * 100).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Dependency Change:</span>
                      <span>{(policySimulation.dependency_ratio_change * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Multi-Modal Reports
                </CardTitle>
                <CardDescription>Export reports in multiple formats</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Button
                    onClick={async () => {
                      setLoading(true)
                      try {
                        const response = await fetch(`/api/multi-modal-reporting/${mineralId}`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ format: "json" }),
                        })
                        if (response.ok) {
                          const data = await response.json()
                          const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
                          const url = URL.createObjectURL(blob)
                          const a = document.createElement("a")
                          a.href = url
                          a.download = `mineral-report-${mineralId}.json`
                          a.click()
                        }
                      } catch (error) {
                        console.error("Failed to generate report:", error)
                      } finally {
                        setLoading(false)
                      }
                    }}
                    disabled={loading}
                    size="sm"
                  >
                    JSON
                  </Button>
                  <Button
                    onClick={async () => {
                      setLoading(true)
                      try {
                        const response = await fetch(`/api/multi-modal-reporting/${mineralId}`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ format: "csv" }),
                        })
                        if (response.ok) {
                          const data = await response.json()
                          const blob = new Blob([data.report], { type: "text/csv" })
                          const url = URL.createObjectURL(blob)
                          const a = document.createElement("a")
                          a.href = url
                          a.download = `mineral-report-${mineralId}.csv`
                          a.click()
                        }
                      } catch (error) {
                        console.error("Failed to generate report:", error)
                      } finally {
                        setLoading(false)
                      }
                    }}
                    disabled={loading}
                    size="sm"
                  >
                    CSV
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
