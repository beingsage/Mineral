"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Loader2, TrendingUp, TrendingDown, Calendar, BarChart3, Activity, AlertTriangle, DollarSign } from "lucide-react"
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts"

interface TrendAnalysisTabProps {
  mineralId?: string
  mineralName?: string
}

interface TimeSeriesData {
  date: string
  value: number
  quantity: number
}

interface SeasonalPattern {
  month: number
  month_name: string
  average_value: number
  average_quantity: number
  seasonal_index: number
  trend_direction: "up" | "down" | "stable"
}

interface StructuralChange {
  date: string
  change_type: string
  magnitude: number
  description: string
  affected_minerals: string[]
}

interface GlobalCorrelation {
  global_index: string
  correlation_coefficient: number
  lag_months: number
  significance: number
}

interface PriceVariation {
  mineral_id: string
  mineral_name: string
  price_per_unit: number
  price_volatility: number
  price_trend: string
  high_price: number
  low_price: number
  price_range_percent: number
}

interface TrendAnalysisResult {
  mineral_id: string
  mineral_name: string
  time_range: {
    start: string
    end: string
  }
  time_series: TimeSeriesData[]
  seasonal_patterns: SeasonalPattern[]
  cyclical_trends: Array<{
    cycle_period: string
    peak_dates: string[]
    trough_dates: string[]
    cycle_amplitude: number
    average_cycle_length_months: number
    current_phase: string
  }>
  structural_changes: StructuralChange[]
  price_variations: PriceVariation[]
  global_correlations: GlobalCorrelation[]
  summary: {
    overall_trend: string
    trend_strength: number
    seasonality_strength: number
    volatility_level: string
    key_insights: string[]
  }
  analyzed_at: string
}

export function TrendAnalysisTab({ mineralId, mineralName }: TrendAnalysisTabProps) {
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState<TrendAnalysisResult | null>(null)
  const [dateRange, setDateRange] = useState({ start: "2017-01-01", end: new Date().toISOString().split("T")[0] })
  const [activeTab, setActiveTab] = useState("overview")

  const runAnalysis = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/trend-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mineralId: mineralId || "lithium",
          startDate: new Date(dateRange.start).toISOString(),
          endDate: new Date(dateRange.end).toISOString(),
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setAnalysis(data.analysis)
      }
    } catch (error) {
      console.error("Error running trend analysis:", error)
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

  const formatPercent = (value: number): string => {
    return `${value.toFixed(1)}%`
  }

  // Prepare chart data
  const timeSeriesChartData = analysis?.time_series.map((d) => ({
    ...d,
    date: new Date(d.date).toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
  })) || []

  const seasonalChartData = analysis?.seasonal_patterns.map((p) => ({
    month: p.month_name.substring(0, 3),
    value: p.average_value,
    seasonalIndex: p.seasonal_index,
    trend: p.trend_direction,
  })) || []

  const correlationChartData = analysis?.global_correlations.map((c) => ({
    index: c.global_index,
    correlation: c.correlation_coefficient * 100,
    significance: c.significance * 100,
  })) || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Trend Analysis</h2>
          <p className="text-sm text-muted-foreground">
            Temporal analysis of critical mineral trade flows from 2017 to present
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
            <Activity className="mr-2 h-4 w-4" />
            Analyze Trends
          </Button>
        </div>
      </div>

      {!analysis && !loading && (
        <Card className="bg-muted/50">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Activity className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">Ready to Analyze Trade Trends</h3>
            <p className="text-muted-foreground text-center max-w-md mb-4">
              Analyze temporal patterns, seasonal variations, cyclical trends, and structural changes in India's
              critical mineral trade data from 2017 to present.
            </p>
            <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>Temporal Analysis (2017-Present)</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                <span>Seasonal Patterns</span>
              </div>
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4" />
                <span>Cyclical Trends</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                <span>Structural Changes</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {loading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Analyzing trade trends...</p>
          </CardContent>
        </Card>
      )}

      {analysis && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="temporal">Time Series</TabsTrigger>
            <TabsTrigger value="seasonal">Seasonal</TabsTrigger>
            <TabsTrigger value="structural">Structural</TabsTrigger>
            <TabsTrigger value="correlations">Correlations</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Overall Trend</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    {analysis.summary.overall_trend === "increasing" ? (
                      <TrendingUp className="h-6 w-6 text-green-600" />
                    ) : analysis.summary.overall_trend === "decreasing" ? (
                      <TrendingDown className="h-6 w-6 text-red-600" />
                    ) : (
                      <Activity className="h-6 w-6 text-gray-600" />
                    )}
                    <span className="text-2xl font-bold capitalize">{analysis.summary.overall_trend}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Trend Strength: {analysis.summary.trend_strength.toFixed(1)}%
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Seasonality</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analysis.summary.seasonality_strength.toFixed(1)}%</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {analysis.summary.seasonality_strength > 20 ? "Strong seasonal patterns" : "Moderate seasonality"}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Volatility</CardTitle>
                </CardHeader>
                <CardContent>
                  <Badge
                    variant={
                      analysis.summary.volatility_level === "high"
                        ? "destructive"
                        : analysis.summary.volatility_level === "medium"
                          ? "default"
                          : "secondary"
                    }
                    className="text-lg px-3 py-1"
                  >
                    {analysis.summary.volatility_level.toUpperCase()}
                  </Badge>
                  <p className="text-xs text-muted-foreground mt-1">Price stability level</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Structural Changes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analysis.structural_changes.length}</div>
                  <p className="text-xs text-muted-foreground mt-1">Regime shifts detected</p>
                </CardContent>
              </Card>
            </div>

            {/* Key Insights */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-yellow-500" />
                  Key Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {analysis.summary.key_insights.map((insight, idx) => (
                    <div key={idx} className="flex items-start gap-2 p-2 bg-muted/50 rounded-lg">
                      <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                      <span>{insight}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Price Variation Summary */}
            {analysis.price_variations.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-green-500" />
                    Price Variations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-3">
                    {analysis.price_variations.slice(0, 3).map((pv, idx) => (
                      <div key={idx} className="border rounded-lg p-3">
                        <div className="font-medium">{pv.mineral_name}</div>
                        <div className="text-sm text-muted-foreground mt-1">
                          <div className="flex justify-between">
                            <span>Avg Price:</span>
                            <span>{formatCurrency(pv.price_per_unit)}/unit</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Volatility:</span>
                            <span>{pv.price_volatility.toFixed(1)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Trend:</span>
                            <Badge variant={pv.price_trend === "increasing" ? "default" : pv.price_trend === "decreasing" ? "destructive" : "secondary"}>
                              {pv.price_trend}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Cycle Analysis */}
            {analysis.cyclical_trends.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-blue-500" />
                    Cyclical Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-4">
                    <div className="text-center p-3 border rounded-lg">
                      <div className="text-2xl font-bold">{analysis.cyclical_trends[0].cycle_period}</div>
                      <div className="text-sm text-muted-foreground">Cycle Period</div>
                    </div>
                    <div className="text-center p-3 border rounded-lg">
                      <div className="text-2xl font-bold">{analysis.cyclical_trends[0].cycle_amplitude.toFixed(1)}%</div>
                      <div className="text-sm text-muted-foreground">Cycle Amplitude</div>
                    </div>
                    <div className="text-center p-3 border rounded-lg">
                      <div className="text-2xl font-bold">{analysis.cyclical_trends[0].average_cycle_length_months.toFixed(0)} mo</div>
                      <div className="text-sm text-muted-foreground">Avg Cycle Length</div>
                    </div>
                    <div className="text-center p-3 border rounded-lg">
                      <Badge
                        variant={
                          analysis.cyclical_trends[0].current_phase === "peak" || analysis.cyclical_trends[0].current_phase === "expansion"
                            ? "default"
                            : analysis.cyclical_trends[0].current_phase === "trough"
                              ? "destructive"
                              : "secondary"
                        }
                        className="text-lg"
                      >
                        {analysis.cyclical_trends[0].current_phase.toUpperCase()}
                      </Badge>
                      <div className="text-sm text-muted-foreground mt-1">Current Phase</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Time Series Tab */}
          <TabsContent value="temporal" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Trade Value Over Time</CardTitle>
                <CardDescription>Monthly trade value from {analysis.time_range.start} to {analysis.time_range.end}</CardDescription>
              </CardHeader>
              <CardContent className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timeSeriesChartData}>
                    <defs>
                      <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 12 }}
                      interval={Math.floor(timeSeriesChartData.length / 12)}
                    />
                    <YAxis tickFormatter={(value) => formatCurrency(value)} tick={{ fontSize: 12 }} />
                    <Tooltip
                      formatter={(value: number) => [formatCurrency(value), "Trade Value"]}
                      labelFormatter={(label) => `Date: ${label}`}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorValue)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Trade Volume Over Time</CardTitle>
                <CardDescription>Monthly quantity traded (metric tons)</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timeSeriesChartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 12 }}
                      interval={Math.floor(timeSeriesChartData.length / 12)}
                    />
                    <YAxis tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(value: number) => [`${(value / 1000).toFixed(1)}K`, "Quantity"]} />
                    <Line
                      type="monotone"
                      dataKey="quantity"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Seasonal Tab */}
          <TabsContent value="seasonal" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Seasonal Pattern</CardTitle>
                  <CardDescription>Average trade value by month (indexed to mean = 100)</CardDescription>
                </CardHeader>
                <CardContent className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={seasonalChartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis domain={[50, 150]} tickFormatter={(value) => `${value}`} tick={{ fontSize: 12 }} />
                      <Tooltip
                        formatter={(value: number) => [`${value.toFixed(1)}%`, "Seasonal Index"]}
                        labelFormatter={(label) => `Month: ${label}`}
                      />
                      <Bar
                        dataKey="seasonalIndex"
                        fill="#3b82f6"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Average Monthly Trade Value</CardTitle>
                  <CardDescription>Actual average values by month</CardDescription>
                </CardHeader>
                <CardContent className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={seasonalChartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis tickFormatter={(value) => formatCurrency(value)} tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value: number) => [formatCurrency(value), "Average Value"]} />
                      <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        dot={{ fill: "#f59e0b", strokeWidth: 2 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Seasonal Patterns Table */}
            <Card>
              <CardHeader>
                <CardTitle>Detailed Seasonal Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2 md:grid-cols-4">
                  {analysis.seasonal_patterns.map((pattern, idx) => (
                    <div key={idx} className="border rounded-lg p-3">
                      <div className="font-medium">{pattern.month_name}</div>
                      <div className="text-sm text-muted-foreground mt-1 space-y-1">
                        <div className="flex justify-between">
                          <span>Avg Value:</span>
                          <span>{formatCurrency(pattern.average_value)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Seasonal Idx:</span>
                          <Badge
                            variant={
                              pattern.seasonal_index > 110
                                ? "default"
                                : pattern.seasonal_index < 90
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {pattern.seasonal_index.toFixed(0)}
                          </Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Trend:</span>
                          <Badge
                            variant={
                              pattern.trend_direction === "up"
                                ? "default"
                                : pattern.trend_direction === "down"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {pattern.trend_direction}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Structural Changes Tab */}
          <TabsContent value="structural" className="space-y-4">
            {analysis.structural_changes.length > 0 ? (
              <div className="space-y-4">
                {analysis.structural_changes.map((change, idx) => (
                  <Card key={idx}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                          <AlertTriangle
                            className={`h-5 w-5 ${
                              change.change_type === "regime_shift"
                                ? "text-blue-500"
                                : change.change_type === "trend_reversal"
                                  ? "text-red-500"
                                  : change.change_type === "volatility_regime"
                                    ? "text-orange-500"
                                    : "text-purple-500"
                            }`}
                          />
                          Structural Change - {new Date(change.date).toLocaleDateString()}
                        </CardTitle>
                        <Badge
                          variant={
                            change.change_type === "regime_shift"
                              ? "default"
                              : change.change_type === "trend_reversal"
                                ? "destructive"
                                : change.change_type === "volatility_regime"
                                  ? "default"
                                  : "secondary"
                          }
                        >
                          {change.change_type.replace("_", " ").toUpperCase()}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="mb-3">{change.description}</p>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>Magnitude: {change.magnitude.toFixed(1)}%</span>
                        <span>Affected Minerals: {change.affected_minerals.length}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Activity className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No significant structural changes detected in the analysis period</p>
                </CardContent>
              </Card>
            )}

            {/* Price Variations */}
            {analysis.price_variations.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Price Variation Analysis</CardTitle>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analysis.price_variations} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis type="number" domain={[0, "dataMax + 20"]} tickFormatter={(value) => `${value.toFixed(0)}%`} />
                      <YAxis type="category" dataKey="mineral_name" width={100} tick={{ fontSize: 12 }} />
                      <Tooltip
                        formatter={(value: number, name: string) => [
                          `${value.toFixed(1)}%`,
                          name === "price_volatility" ? "Volatility" : name,
                        ]}
                      />
                      <Bar dataKey="price_volatility" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Correlations Tab */}
          <TabsContent value="correlations" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Global Index Correlations</CardTitle>
                  <CardDescription>Correlation with global market conditions</CardDescription>
                </CardHeader>
                <CardContent className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={correlationChartData}>
                      <PolarGrid className="stroke-muted" />
                      <PolarAngleAxis dataKey="index" tick={{ fontSize: 11 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                      <Radar
                        name="Correlation"
                        dataKey="correlation"
                        stroke="#3b82f6"
                        fill="#3b82f6"
                        fillOpacity={0.5}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Correlation Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analysis.global_correlations.map((corr, idx) => (
                      <div key={idx} className="border rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium">{corr.global_index}</span>
                          <Badge
                            variant={
                              corr.correlation_coefficient > 0.5
                                ? "default"
                                : corr.correlation_coefficient < -0.5
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            r = {corr.correlation_coefficient.toFixed(2)}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground space-y-1">
                          <div className="flex justify-between">
                            <span>Significance:</span>
                            <span>{(corr.significance * 100).toFixed(0)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Lag:</span>
                            <span>{corr.lag_months} month(s)</span>
                          </div>
                        </div>
                        <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className={`h-full ${corr.correlation_coefficient > 0 ? "bg-green-500" : "bg-red-500"}`}
                            style={{ width: `${Math.abs(corr.correlation_coefficient) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Correlation vs Significance</CardTitle>
                <CardDescription>Scatter plot of correlation strength vs statistical significance</CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={analysis.global_correlations}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="correlation_coefficient"
                      domain={[-1, 1]}
                      tickFormatter={(value) => value.toFixed(1)}
                    />
                    <YAxis
                      dataKey="significance"
                      domain={[0, 1]}
                      tickFormatter={(value) => `${(value * 100).toFixed(0)}%`}
                    />
                    <Tooltip
                      formatter={(value: number, name: string) => [
                        name === "correlation_coefficient" ? value.toFixed(2) : `${(value * 100).toFixed(0)}%`,
                        name === "correlation_coefficient" ? "Correlation" : "Significance",
                      ]}
                      labelFormatter={(label) => label}
                    />
                    <Bar dataKey="significance" fill="#3b82f6" fillOpacity={0.3} />
                    <Line
                      type="monotone"
                      dataKey="correlation_coefficient"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      dot={{ fill: "#f59e0b", strokeWidth: 2, r: 6 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}

// Simple Lightbulb icon component since it's not imported
function Lightbulb({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M9 18h6" />
      <path d="M10 22h4" />
      <path d="M12 2v1" />
      <path d="M12 7a5 5 0 0 1-5 5 5 5 0 0 1-4-2 9 9 0 0 0 8 6 5 5 0 0 1-4 2 5 5 0 0 1-5-5Z" />
    </svg>
  )
}

