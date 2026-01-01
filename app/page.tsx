"use client"

import { useState, useEffect } from "react"
import { MineralSelector } from "@/components/mineral-selector"
import { MineralOverview } from "@/components/mineral-overview"
import { RiskGauge } from "@/components/risk-gauge"
import { ForecastChart } from "@/components/forecast-chart"
import { SupplierConcentration } from "@/components/supplier-concentration"
import { ScenarioSimulator } from "@/components/scenario-simulator"
import { ScenarioResults } from "@/components/scenario-results"
import { TradeFlowMap } from "@/components/trade-flow-map"
import { AlertCenter } from "@/components/alert-center"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Loader2, TrendingUp, Shield, BarChart3, Lightbulb } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import type { Mineral, SupplyRisk, Forecast, Scenario } from "@/lib/types/mineral"
import { AdvancedAnalyticsTab } from "@/components/advanced-analytics-tab"
import { EXIMAnalysisTab } from "@/components/exim-analysis-tab"
import { TrendAnalysisTab } from "@/components/trend-analysis-tab"
import { CascadeAnalyzer } from "@/components/cascade-analyzer"
import { ReserveOptimizer } from "@/components/reserve-optimizer"
import { ResilienceDashboard } from "@/components/resilience-dashboard"
import { SystemHealthMonitor } from "@/components/system-health-monitor"
import { InstitutionalMemory } from "@/components/institutional-memory"

export default function DashboardPage() {
  const [selectedMineral, setSelectedMineral] = useState<Mineral | null>(null)
  const [risk, setRisk] = useState<SupplyRisk | null>(null)
  const [forecasts, setForecasts] = useState<Forecast[]>([])
  const [scenarios, setScenarios] = useState<Scenario[]>([])
  const [tradeFlows, setTradeFlows] = useState<any[]>([])
  const [anovaResult, setAnovaResult] = useState<any>(null)
  const [hypothesisResult, setHypothesisResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (selectedMineral?._id) {
      loadMineralData(selectedMineral._id)
    }
  }, [selectedMineral])

  const loadMineralData = async (mineralId: string) => {
    setLoading(true)
    try {
      const [riskRes, forecastRes, scenarioRes, flowsRes] = await Promise.all([
        fetch(`/api/risk/${mineralId}`),
        fetch(`/api/forecasts/${mineralId}?limit=12`),
        fetch(`/api/scenarios?mineralId=${mineralId}`),
        fetch(`/api/analytics/trade-flows/${mineralId}`),
      ])

      if (riskRes.ok) {
        const riskData = await riskRes.json()
        setRisk(riskData.risk)
      }

      if (forecastRes.ok) {
        const forecastData = await forecastRes.json()
        setForecasts(forecastData.forecasts)
      }

      if (scenarioRes.ok) {
        const scenarioData = await scenarioRes.json()
        setScenarios(scenarioData.scenarios)
      }

      if (flowsRes.ok) {
        const flowsData = await flowsRes.json()
        setTradeFlows(flowsData.flows || [])
      }
    } catch (error) {
      console.error("Failed to load mineral data:", error)
    } finally {
      setLoading(false)
    }
  }

  const generateRisk = async () => {
    if (!selectedMineral?._id) return

    setLoading(true)
    try {
      const response = await fetch(`/api/risk/${selectedMineral._id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: new Date().toISOString() }),
      })

      if (response.ok) {
        const data = await response.json()
        setRisk(data.risk)
      }
    } catch (error) {
      console.error("Failed to generate risk:", error)
    } finally {
      setLoading(false)
    }
  }

  const generateForecast = async () => {
    if (!selectedMineral?._id) return

    setLoading(true)
    try {
      const targetDate = new Date()
      targetDate.setMonth(targetDate.getMonth() + 3)

      const response = await fetch(`/api/forecasts/${selectedMineral._id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetDate: targetDate.toISOString(),
          modelType: "hybrid",
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setForecasts([data.forecast, ...forecasts])
      }
    } catch (error) {
      console.error("Failed to generate forecast:", error)
    } finally {
      setLoading(false)
    }
  }

  const runANOVA = async () => {
    if (!selectedMineral?._id || tradeFlows.length < 3) return

    setLoading(true)
    try {
      const countries = tradeFlows.slice(0, 5).map((f) => f.country)
      const endDate = new Date()
      const startDate = new Date()
      startDate.setFullYear(endDate.getFullYear() - 2)

      const response = await fetch("/api/analytics/anova", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mineralId: selectedMineral._id,
          countries,
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setAnovaResult(data.result)
      }
    } catch (error) {
      console.error("Failed to run ANOVA:", error)
    } finally {
      setLoading(false)
    }
  }

  const runHypothesisTest = async (hypothesisType: "increasing" | "decreasing" | "no_change") => {
    if (!selectedMineral?._id) return

    setLoading(true)
    try {
      const endDate = new Date()
      const startDate = new Date()
      startDate.setFullYear(endDate.getFullYear() - 3)

      const response = await fetch("/api/analytics/hypothesis-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mineralId: selectedMineral._id,
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          hypothesisType,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setHypothesisResult(data.result)
      }
    } catch (error) {
      console.error("Failed to run hypothesis test:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Critical Mineral Intelligence Platform</h1>
              <p className="text-muted-foreground">National Strategic Resource Monitoring System</p>
            </div>
            <Shield className="h-12 w-12 text-primary" />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="max-w-md">
            <MineralSelector onSelect={setSelectedMineral} selectedMineral={selectedMineral} />
          </div>
        </div>

        {!selectedMineral ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <BarChart3 className="mb-4 h-16 w-16 text-muted-foreground" />
              <h3 className="mb-2 text-lg font-semibold">Select a Mineral to Begin</h3>
              <p className="text-center text-sm text-muted-foreground">
                Choose a critical mineral from the dropdown above to view intelligence, forecasts, and risk analysis
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <AlertCenter />

            <Tabs defaultValue="overview" className="space-y-6">
              <TabsList className="grid w-full grid-cols-9">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="risk">Risk Analysis</TabsTrigger>
                <TabsTrigger value="forecast">Forecasting</TabsTrigger>
                <TabsTrigger value="scenarios">Scenarios</TabsTrigger>
                <TabsTrigger value="analytics">Analytics</TabsTrigger>
                <TabsTrigger value="advanced">Advanced</TabsTrigger>
                <TabsTrigger value="exim">EXIM</TabsTrigger>
                <TabsTrigger value="trends">Trends</TabsTrigger>
                <TabsTrigger value="ministry">Ministry</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-6">
                <MineralOverview mineral={selectedMineral} />

                {risk && (
                  <div className="grid gap-4 md:grid-cols-4">
                    <RiskGauge
                      title="Import Dependency"
                      value={risk.import_dependency_ratio}
                      level={
                        risk.import_dependency_ratio > 80
                          ? "critical"
                          : risk.import_dependency_ratio > 60
                            ? "high"
                            : "medium"
                      }
                      description="Reliance on imports vs domestic supply"
                    />
                    <RiskGauge
                      title="Supplier Concentration"
                      value={risk.supplier_concentration_hhi}
                      level={
                        risk.supplier_concentration_hhi > 2500
                          ? "critical"
                          : risk.supplier_concentration_hhi > 1500
                            ? "high"
                            : "medium"
                      }
                      description="HHI Index - market concentration"
                      max={10000}
                    />
                    <RiskGauge
                      title="Price Volatility"
                      value={risk.price_volatility_index}
                      level={
                        risk.price_volatility_index > 30 ? "high" : risk.price_volatility_index > 15 ? "medium" : "low"
                      }
                      description="Coefficient of variation"
                    />
                    <RiskGauge
                      title="Supply Shock Risk"
                      value={risk.supply_shock_sensitivity * 100}
                      level={risk.risk_level}
                      description="Composite risk indicator"
                    />
                  </div>
                )}
              </TabsContent>

              <TabsContent value="risk" className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold">Supply Risk Analysis</h2>
                    <p className="text-sm text-muted-foreground">Comprehensive dependency and concentration metrics</p>
                  </div>
                  <Button onClick={generateRisk} disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <Shield className="mr-2 h-4 w-4" />
                    Generate Risk
                  </Button>
                </div>

                {risk ? (
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="space-y-6">
                      <Card>
                        <CardHeader>
                          <CardTitle>Risk Summary</CardTitle>
                          <CardDescription>Analysis date: {new Date(risk.date).toLocaleDateString()}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="flex items-center justify-between border-b pb-2">
                            <span className="text-sm">Import Dependency Ratio</span>
                            <span className="font-semibold">
                              {typeof risk.import_dependency_ratio === "number" ? `${risk.import_dependency_ratio.toFixed(1)}%` : "N/A"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between border-b pb-2">
                            <span className="text-sm">Supplier Concentration (HHI)</span>
                            <span className="font-semibold">
                              {typeof risk.supplier_concentration_hhi === "number" ? risk.supplier_concentration_hhi.toFixed(0) : "N/A"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between border-b pb-2">
                            <span className="text-sm">Price Volatility Index</span>
                            <span className="font-semibold">
                              {typeof risk.price_volatility_index === "number" ? `${risk.price_volatility_index.toFixed(1)}%` : "N/A"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm">Supply Shock Sensitivity</span>
                            <span className="font-semibold">
                              {typeof risk.supply_shock_sensitivity === "number" ? `${(risk.supply_shock_sensitivity * 100).toFixed(1)}%` : "N/A"}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    <SupplierConcentration suppliers={risk.top_suppliers || []} />
                  </div>
                ) : (
                  <Card>
                    <CardContent className="flex flex-col items-center justify-center py-16">
                      <Shield className="mb-4 h-16 w-16 text-muted-foreground" />
                      <h3 className="mb-2 text-lg font-semibold">No Risk Data Available</h3>
                      <p className="mb-4 text-center text-sm text-muted-foreground">
                        Generate a risk analysis to view supply chain vulnerabilities
                      </p>
                      <Button onClick={generateRisk}>Generate Risk Analysis</Button>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="forecast" className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold">Import Forecasting</h2>
                    <p className="text-sm text-muted-foreground">Predictive analytics with confidence intervals</p>
                  </div>
                  <Button onClick={generateForecast} disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <TrendingUp className="mr-2 h-4 w-4" />
                    Generate Forecast
                  </Button>
                </div>

                {forecasts.length > 0 ? (
                  <ForecastChart forecasts={forecasts} />
                ) : (
                  <Card>
                    <CardContent className="flex flex-col items-center justify-center py-16">
                      <TrendingUp className="mb-4 h-16 w-16 text-muted-foreground" />
                      <h3 className="mb-2 text-lg font-semibold">No Forecasts Available</h3>
                      <p className="mb-4 text-center text-sm text-muted-foreground">
                        Generate forecasts to predict future import trends
                      </p>
                      <Button onClick={generateForecast}>Generate Forecast</Button>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="scenarios" className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold">Scenario Planning</h2>
                  <p className="text-sm text-muted-foreground">Model policy interventions and supply disruptions</p>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <div>
                    {forecasts.length > 0 ? (
                      <ScenarioSimulator
                        mineralId={selectedMineral._id!}
                        baseForecastId={forecasts[0]._id!}
                        onScenarioCreated={() => loadMineralData(selectedMineral._id!)}
                      />
                    ) : (
                      <Card>
                        <CardContent className="flex flex-col items-center justify-center py-16">
                          <Lightbulb className="mb-4 h-16 w-16 text-muted-foreground" />
                          <h3 className="mb-2 text-lg font-semibold">Generate a Forecast First</h3>
                          <p className="text-center text-sm text-muted-foreground">
                            Scenarios require a baseline forecast to model against
                          </p>
                        </CardContent>
                      </Card>
                    )}
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Recent Scenarios</h3>
                    {scenarios.length > 0 ? (
                      scenarios
                        .slice(0, 3)
                        .map((scenario) => <ScenarioResults key={scenario._id} scenario={scenario} />)
                    ) : (
                      <Card>
                        <CardContent className="flex flex-col items-center justify-center py-16">
                          <Lightbulb className="mb-4 h-16 w-16 text-muted-foreground" />
                          <p className="text-center text-sm text-muted-foreground">No scenarios created yet</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="analytics" className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold">Statistical Analytics</h2>
                  <p className="text-sm text-muted-foreground">Rigorous statistical analysis and hypothesis testing</p>
                </div>

                {tradeFlows.length > 0 && <TradeFlowMap mineralName={selectedMineral.name} flows={tradeFlows} />}

                <Card>
                  <CardHeader>
                    <CardTitle>ANOVA Analysis</CardTitle>
                    <CardDescription>Compare import values across multiple countries</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button onClick={runANOVA} disabled={loading || tradeFlows.length < 3}>
                      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Run ANOVA Test
                    </Button>

                    {anovaResult && (
                      <div className="space-y-2 rounded-lg border p-4">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">F-Statistic</span>
                          <span>{anovaResult.f_statistic.toFixed(4)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-medium">P-Value</span>
                          <span>{anovaResult.p_value.toFixed(4)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Statistically Significant</span>
                          <Badge variant={anovaResult.significant ? "default" : "secondary"}>
                            {anovaResult.significant ? "Yes (p < 0.05)" : "No"}
                          </Badge>
                        </div>
                        {anovaResult.significant && (
                          <p className="text-sm text-muted-foreground">
                            There are statistically significant differences in import values across countries
                          </p>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Trend Hypothesis Testing</CardTitle>
                    <CardDescription>Mann-Kendall test for trend significance</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex gap-2">
                      <Button onClick={() => runHypothesisTest("increasing")} disabled={loading} variant="outline">
                        Test Increasing Trend
                      </Button>
                      <Button onClick={() => runHypothesisTest("decreasing")} disabled={loading} variant="outline">
                        Test Decreasing Trend
                      </Button>
                    </div>

                    {hypothesisResult && (
                      <div className="space-y-2 rounded-lg border p-4">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Test Statistic (Z)</span>
                          <span>{hypothesisResult.test_statistic.toFixed(4)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-medium">P-Value</span>
                          <span>{hypothesisResult.p_value.toFixed(4)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Reject Null Hypothesis</span>
                          <Badge variant={hypothesisResult.reject_null ? "default" : "secondary"}>
                            {hypothesisResult.reject_null ? "Yes" : "No"}
                          </Badge>
                        </div>
                        <p className="text-sm">{hypothesisResult.conclusion}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="advanced" className="space-y-6">
                <AdvancedAnalyticsTab mineralId={selectedMineral._id!} mineralName={selectedMineral.name} />
              </TabsContent>

              <TabsContent value="exim" className="space-y-6">
                <EXIMAnalysisTab mineralId={selectedMineral._id!} mineralName={selectedMineral.name} />
              </TabsContent>

              <TabsContent value="trends" className="space-y-6">
                <TrendAnalysisTab mineralId={selectedMineral._id!} mineralName={selectedMineral.name} />
              </TabsContent>

              <TabsContent value="ministry" className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold">Ministry-Grade Intelligence</h2>
                  <p className="text-sm text-muted-foreground">
                    Advanced geopolitical analysis and strategic planning tools for policymakers
                  </p>
                </div>

                <div className="space-y-6">
                  {/* Feature 1: Geopolitical Risk Cascade Engine */}
                  <CascadeAnalyzer mineralId={selectedMineral._id!} />

                  {/* Feature 2: Strategic Reserve Optimization System */}
                  <ReserveOptimizer mineralId={selectedMineral._id!} />

                  {/* Feature 3: Supply Chain Resilience Dashboard */}
                  <ResilienceDashboard mineralId={selectedMineral._id!} />

                  {/* System Health and Institutional Memory */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    <SystemHealthMonitor />
                    <InstitutionalMemory />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>
    </div>
  )
}
