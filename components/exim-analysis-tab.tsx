"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Loader2, TrendingUp, TrendingDown, Globe, BarChart3, PieChart, AlertCircle, Calculator } from "lucide-react"

interface EXIMAnalysisTabProps {
  mineralId?: string
  mineralName?: string
}

export function EXIMAnalysisTab({ mineralId, mineralName }: EXIMAnalysisTabProps) {
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState<any>(null)
  const [dateRange, setDateRange] = useState({ start: "2021-01-01", end: "2024-12-31" })
  const [activeTab, setActiveTab] = useState("summary")

  const runAnalysis = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/exim-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate: new Date(dateRange.start).toISOString(),
          endDate: new Date(dateRange.end).toISOString(),
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setAnalysis(data.analysis)
      } else {
        console.error("Failed to run EXIM analysis")
      }
    } catch (error) {
      console.error("Error running EXIM analysis:", error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (value: number): string => {
    if (value >= 1000000000) return `$${(value / 1000000000).toFixed(2)}B`
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`
    if (value >= 1000) return `$${(value / 1000).toFixed(2)}K`
    return `$${value.toFixed(2)}`
  }

  const formatNumber = (value: number): string => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(2)}M`
    if (value >= 1000) return `${(value / 1000).toFixed(2)}K`
    return value.toFixed(2)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">EXIM Data Analysis</h2>
          <p className="text-sm text-muted-foreground">
            Comprehensive analysis of India's trade data for critical minerals using DGCI&S data
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              className="px-3 py-2 border rounded-md text-sm"
            />
            <span className="text-muted-foreground">to</span>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              className="px-3 py-2 border rounded-md text-sm"
            />
          </div>
          <Button onClick={runAnalysis} disabled={loading} size="lg">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <BarChart3 className="mr-2 h-4 w-4" />
            Analyze EXIM Data
          </Button>
        </div>
      </div>

      {!analysis && !loading && (
        <Card className="bg-muted/50">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Globe className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">Ready to Analyze EXIM Data</h3>
            <p className="text-muted-foreground text-center max-w-md mb-4">
              This analysis examines India's import-export patterns for 30 critical minerals using data from the
              Directorate General of Commercial Intelligence and Statistics (DGCI&S).
            </p>
            <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                <span>Trade Patterns & Trends</span>
              </div>
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                <span>Trading Partners</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                <span>Dependency Ratios</span>
              </div>
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4" />
                <span>ANOVA Comparisons</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {loading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Analyzing EXIM data from DGCI&S...</p>
          </CardContent>
        </Card>
      )}

      {analysis && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="summary">Summary</TabsTrigger>
            <TabsTrigger value="patterns">Trade Patterns</TabsTrigger>
            <TabsTrigger value="partners">Trading Partners</TabsTrigger>
            <TabsTrigger value="dependencies">Dependencies</TabsTrigger>
            <TabsTrigger value="balance">Trade Balance</TabsTrigger>
          </TabsList>

          {/* Summary Tab */}
          <TabsContent value="summary" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Imports</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(analysis.summary.total_imports_usd)}</div>
                  <p className="text-xs text-muted-foreground">Critical minerals (3-year period)</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Exports</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(analysis.summary.total_exports_usd)}</div>
                  <p className="text-xs text-muted-foreground">Critical minerals (3-year period)</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Trade Balance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div
                    className={`text-2xl font-bold ${
                      analysis.summary.trade_balance_usd >= 0 ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {formatCurrency(analysis.summary.trade_balance_usd)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {analysis.summary.trade_balance_usd >= 0 ? "Trade Surplus" : "Trade Deficit"}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">YoY Growth</CardTitle>
                </CardHeader>
                <CardContent>
                  <div
                    className={`text-2xl font-bold flex items-center gap-1 ${
                      analysis.summary.year_over_year_growth >= 0 ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    {analysis.summary.year_over_year_growth >= 0 ? (
                      <TrendingUp className="h-4 w-4" />
                    ) : (
                      <TrendingDown className="h-4 w-4" />
                    )}
                    {analysis.summary.year_over_year_growth.toFixed(1)}%
                  </div>
                  <p className="text-xs text-muted-foreground">Import value growth year-over-year</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>ANOVA Statistical Analysis</CardTitle>
                <CardDescription>
                  Analysis of Variance comparing trade performance across different categories, time periods, and
                  trading partners
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analysis.anova_comparisons.map((comparison: any, idx: number) => (
                    <div key={idx} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium capitalize">{comparison.comparison_type.replace("_", " ")}</h4>
                        <Badge variant={comparison.significant ? "default" : "secondary"}>
                          {comparison.significant ? "Significant" : "Not Significant"} (p={comparison.p_value.toFixed(4)})
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>F-statistic: {comparison.f_statistic.toFixed(2)}</span>
                        <span>Groups: {comparison.groups.length}</span>
                      </div>
                      <div className="mt-2 space-y-1">
                        {comparison.groups.slice(0, 5).map((group: any, gidx: number) => (
                          <div key={gidx} className="flex items-center justify-between text-sm">
                            <span>{group.name}</span>
                            <span className="text-muted-foreground">
                              Mean: {formatCurrency(group.mean_value)} (n={group.sample_size})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Trade Patterns Tab */}
          <TabsContent value="patterns" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {analysis.trade_patterns.slice(0, 12).map((pattern: any, idx: number) => (
                <Card key={idx}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{pattern.mineral_name}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Import Trend</span>
                      <Badge
                        variant={
                          pattern.import_trend === "increasing"
                            ? "default"
                            : pattern.import_trend === "decreasing"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {pattern.import_trend === "increasing" ? (
                          <TrendingUp className="h-3 w-3 mr-1" />
                        ) : pattern.import_trend === "decreasing" ? (
                          <TrendingDown className="h-3 w-3 mr-1" />
                        ) : null}
                        {pattern.import_trend}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Export Trend</span>
                      <Badge
                        variant={
                          pattern.export_trend === "increasing"
                            ? "default"
                            : pattern.export_trend === "decreasing"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {pattern.export_trend === "increasing" ? (
                          <TrendingUp className="h-3 w-3 mr-1" />
                        ) : pattern.export_trend === "decreasing" ? (
                          <TrendingDown className="h-3 w-3 mr-1" />
                        ) : null}
                        {pattern.export_trend}
                      </Badge>
                    </div>
                    <div className="pt-2 border-t">
                      <div className="flex justify-between text-sm">
                        <span>Avg. Annual Imports</span>
                        <span className="font-medium">{formatCurrency(pattern.avg_annual_imports_usd)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Avg. Annual Exports</span>
                        <span className="font-medium">{formatCurrency(pattern.avg_annual_exports_usd)}</span>
                      </div>
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground pt-1">
                      <span>Peak Import: {pattern.peak_import_month}</span>
                      <span>Peak Export: {pattern.peak_export_month}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Trading Partners Tab */}
          <TabsContent value="partners" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {/* Top Import Partners */}
              <Card>
                <CardHeader>
                  <CardTitle>Top Import Sources</CardTitle>
                  <CardDescription>Major countries supplying critical minerals to India</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analysis.trading_partners
                      .filter((p: any) => p.trade_type === "import")
                      .slice(0, 10)
                      .map((partner: any, idx: number) => (
                        <div key={idx} className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium">
                            {idx + 1}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <span className="font-medium">{partner.country}</span>
                              <Badge
                                variant={partner.trend === "growing" ? "default" : partner.trend === "declining" ? "destructive" : "secondary"}
                              >
                                {partner.yoy_growth_rate > 0 ? "+" : ""}
                                {partner.yoy_growth_rate.toFixed(1)}%
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <Progress value={partner.share_percentage} className="flex-1 h-2" />
                              <span className="text-xs text-muted-foreground w-12">
                                {partner.share_percentage.toFixed(1)}%
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>

              {/* Top Export Destinations */}
              <Card>
                <CardHeader>
                  <CardTitle>Top Export Destinations</CardTitle>
                  <CardDescription>Major countries importing critical minerals from India</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analysis.trading_partners
                      .filter((p: any) => p.trade_type === "export")
                      .slice(0, 10)
                      .map((partner: any, idx: number) => (
                        <div key={idx} className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium">
                            {idx + 1}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <span className="font-medium">{partner.country}</span>
                              <Badge
                                variant={partner.trend === "growing" ? "default" : partner.trend === "declining" ? "destructive" : "secondary"}
                              >
                                {partner.yoy_growth_rate > 0 ? "+" : ""}
                                {partner.yoy_growth_rate.toFixed(1)}%
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <Progress value={partner.share_percentage} className="flex-1 h-2" />
                              <span className="text-xs text-muted-foreground w-12">
                                {partner.share_percentage.toFixed(1)}%
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Dependencies Tab */}
          <TabsContent value="dependencies" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {analysis.dependency_ratios.slice(0, 12).map((dep: any, idx: number) => (
                <Card key={idx}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{dep.mineral_name}</CardTitle>
                      <Badge
                        variant={
                          dep.risk_level === "critical"
                            ? "destructive"
                            : dep.risk_level === "high"
                              ? "default"
                              : "secondary"
                        }
                      >
                        {dep.risk_level}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span>Import Dependency</span>
                      <span className="font-medium">{dep.import_dependency_ratio.toFixed(1)}%</span>
                    </div>
                    <Progress value={dep.import_dependency_ratio} className="h-2" />

                    <div className="flex justify-between text-sm">
                      <span>Supplier Concentration (HHI)</span>
                      <span className="font-medium">{dep.concentration_hhi.toFixed(3)}</span>
                    </div>
                    <Progress value={dep.concentration_hhi * 100} className="h-2" />

                    <div className="pt-2 border-t">
                      <p className="text-xs text-muted-foreground mb-2">Top Suppliers:</p>
                      <div className="space-y-1">
                        {dep.top_suppliers.slice(0, 3).map((supplier: any, sidx: number) => (
                          <div key={sidx} className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-1">
                              {supplier.is_friendly_nation && (
                                <span className="text-green-600">✓</span>
                              )}
                              {supplier.country}
                            </span>
                            <span className="text-muted-foreground">{supplier.share_percentage.toFixed(1)}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Trade Balance Tab */}
          <TabsContent value="balance" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {analysis.trade_balance_trends.slice(0, 12).map((trend: any, idx: number) => (
                <Card key={idx}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{trend.mineral_name}</CardTitle>
                      <Badge
                        variant={
                          trend.balance_trend === "improving"
                            ? "default"
                            : trend.balance_trend === "worsening"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {trend.balance_trend}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Current Balance</span>
                      <span
                        className={`font-bold ${
                          trend.current_balance >= 0 ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {formatCurrency(trend.current_balance)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="bg-red-50 p-2 rounded">
                        <span className="text-red-600">Deficit Years</span>
                        <div className="font-bold">{trend.trade_deficit_years}</div>
                      </div>
                      <div className="bg-green-50 p-2 rounded">
                        <span className="text-green-600">Surplus Years</span>
                        <div className="font-bold">{trend.trade_surplus_years}</div>
                      </div>
                    </div>
                    {trend.avg_annual_deficit > 0 && (
                      <div className="text-sm text-muted-foreground">
                        Avg. Annual Deficit: {formatCurrency(trend.avg_annual_deficit)}
                      </div>
                    )}
                    {trend.economic_implications.length > 0 && (
                      <div className="pt-2 border-t">
                        <p className="text-xs text-muted-foreground mb-1">Economic Implications:</p>
                        <ul className="text-xs space-y-1">
                          {trend.economic_implications.slice(0, 2).map((impl: string, i: number) => (
                            <li key={i} className="flex items-start gap-1">
                              <AlertCircle className="h-3 w-3 mt-0.5 text-amber-500" />
                              <span>{impl}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}

