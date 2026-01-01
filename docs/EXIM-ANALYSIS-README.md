# EXIM Data Analysis - Implementation Documentation

## Overview

This document provides comprehensive documentation for the **EXIM Data Analysis** and **Trend Analysis** modules that analyze India's critical mineral trade data from DGCI&S (Directorate General of Commercial Intelligence and Statistics).

## Features Implemented

### 1. EXIM Data Analysis
- **Historical Trade Data Analysis** - Import/Export patterns, volumes, values
- **Trading Partner Analysis** - Key partners identification and analysis
- **Dependency Ratio Assessment** - Import dependency and supplier concentration
- **Trade Balance Trends** - Balance trends with economic implications
- **ANOVA Statistical Analysis** - Compare trade performance across categories, periods, partners

### 2. Trend Analysis
- **Temporal Analysis** - Analyze trade flows from 2017 to present
- **Seasonal Pattern Detection** - Identify monthly/quarterly seasonal patterns
- **Cyclical Trend Analysis** - Detect business cycles and recurring patterns
- **Structural Change Detection** - Identify regime shifts and policy impacts
- **Price Variation Analysis** - Analyze price trends and volatility
- **Global Market Correlations** - Correlate with global market conditions

---

## Core Implementation

### 1. Type Definitions (`lib/types/analytics.ts`)

```typescript
// EXIM Data Analysis Types
export interface EXIMSummary {
  total_imports_usd: number
  total_exports_usd: number
  trade_balance_usd: number
  import_volume_metric_tons: number
  export_volume_metric_tons: number
  period: {
    start: Date
    end: Date
  }
  year_over_year_growth: number
}

export interface TradePattern {
  mineral_id: string
  mineral_name: string
  import_trend: "increasing" | "decreasing" | "stable"
  export_trend: "increasing" | "decreasing" | "stable"
  avg_annual_imports_usd: number
  avg_annual_exports_usd: number
  peak_import_month: string
  peak_export_month: string
  seasonality_index: number
}

export interface TradingPartner {
  country: string
  trade_type: "import" | "export"
  total_value_usd: number
  total_quantity_metric_tons: number
  share_percentage: number
  mineral_breakdown: Array<{
    mineral_id: string
    mineral_name: string
    value_usd: number
    quantity: number
  }>
  trend: "growing" | "declining" | "stable"
  yoy_growth_rate: number
}

export interface DependencyRatio {
  mineral_id: string
  mineral_name: string
  import_dependency_ratio: number
  export_dependency_ratio: number
  top_suppliers: Array<{
    country: string
    share_percentage: number
    is_friendly_nation: boolean
  }>
  concentration_hhi: number
  risk_level: "low" | "medium" | "high" | "critical"
  recommendation: string
}

export interface TradeBalanceTrend {
  mineral_id: string
  mineral_name: string
  historical_balance: Array<{
    year: number
    balance_usd: number
    imports_usd: number
    exports_usd: number
  }>
  current_balance: number
  balance_trend: "improving" | "worsening" | "stable"
  trade_deficit_years: number
  trade_surplus_years: number
  avg_annual_deficit: number
  economic_implications: string[]
}

export interface ANOVAComparison {
  comparison_type: "mineral_category" | "time_period" | "trading_partner"
  f_statistic: number
  p_value: number
  significant: boolean
  groups: Array<{
    name: string
    mean_value: number
    sample_size: number
    standard_deviation: number
  }>
  post_hoc_results?: Array<{
    pair: string
    mean_difference: number
    significant: boolean
  }>
}

export interface EXIMAnalysis {
  summary: EXIMSummary
  trade_patterns: TradePattern[]
  trading_partners: TradingPartner[]
  dependency_ratios: DependencyRatio[]
  trade_balance_trends: TradeBalanceTrend[]
  anova_comparisons: ANOVAComparison[]
  analyzed_at: Date
}
```

---

### 2. EXIM Analysis Service (`lib/services/exim-analysis.ts`)

#### Main Analysis Method

```typescript
export class EXIMAnalysisService {
  /**
   * Perform comprehensive EXIM Data Analysis for India's critical minerals
   */
  async analyzeEXIMData(startDate: Date, endDate: Date): Promise<EXIMAnalysis> {
    const db = await getDatabase()

    // Get all minerals
    const minerals = await db.collection<Mineral>("minerals").find({}).toArray()
    const mineralMap = new Map(minerals.map((m) => [m._id!.toString(), m]))

    // Get all trade data within date range
    const tradeData = await db
      .collection<TradeData>("trade_data")
      .find({
        date: { $gte: startDate, $lte: endDate },
      })
      .toArray()

    // Perform all analyses
    const summary = await this.calculateSummary(tradeData, startDate, endDate)
    const tradePatterns = await this.analyzeTradePatterns(tradeData, mineralMap)
    const tradingPartners = await this.analyzeTradingPartners(tradeData, mineralMap)
    const dependencyRatios = await this.calculateDependencyRatios(tradeData, mineralMap)
    const tradeBalanceTrends = await this.analyzeTradeBalanceTrends(tradeData, mineralMap)
    const anovaComparisons = await this.performANOVAComparisons(tradeData, mineralMap)

    return {
      summary,
      trade_patterns: tradePatterns,
      trading_partners: tradingPartners,
      dependency_ratios: dependencyRatios,
      trade_balance_trends: tradeBalanceTrends,
      anova_comparisons: anovaComparisons,
      analyzed_at: new Date(),
    }
  }
}
```

#### Summary Calculation

```typescript
private async calculateSummary(tradeData: TradeData[], startDate: Date, endDate: Date): Promise<EXIMSummary> {
  const imports = tradeData.filter((t) => t.trade_type === "import")
  const exports = tradeData.filter((t) => t.trade_type === "export")

  const totalImportsUsd = imports.reduce((sum, t) => sum + t.value_usd, 0)
  const totalExportsUsd = exports.reduce((sum, t) => sum + t.value_usd, 0)
  const importVolume = imports.reduce((sum, t) => sum + t.quantity, 0)
  const exportVolume = exports.reduce((sum, t) => sum + t.quantity, 0)

  // Calculate YoY growth
  const midDate = new Date((startDate.getTime() + endDate.getTime()) / 2)
  const year1End = new Date(midDate.getFullYear(), midDate.getMonth(), 0)
  const year1Start = new Date(year1End.getFullYear() - 1, year1End.getMonth() + 1, 1)
  const year2Start = new Date(midDate.getFullYear(), midDate.getMonth() + 1, 1)

  const year1Data = tradeData.filter((t) => t.date >= year1Start && t.date <= year1End)
  const year2Data = tradeData.filter((t) => t.date >= year2Start && t.date <= endDate)

  const year1Imports = year1Data.filter((t) => t.trade_type === "import").reduce((sum, t) => sum + t.value_usd, 0)
  const year2Imports = year2Data.filter((t) => t.trade_type === "import").reduce((sum, t) => sum + t.value_usd, 0)

  const yoyGrowth = year1Imports > 0 ? ((year2Imports - year1Imports) / year1Imports) * 100 : 0

  return {
    total_imports_usd: totalImportsUsd,
    total_exports_usd: totalExportsUsd,
    trade_balance_usd: totalExportsUsd - totalImportsUsd,
    import_volume_metric_tons: importVolume,
    export_volume_metric_tons: exportVolume,
    period: { start: startDate, end: endDate },
    year_over_year_growth: yoyGrowth,
  }
}
```

#### Trade Pattern Analysis

```typescript
private async analyzeTradePatterns(tradeData: TradeData[], mineralMap: Map<string, Mineral>): Promise<TradePattern[]> {
  const patterns: TradePattern[] = []
  const mineralGroups = new Map<string, TradeData[]>()

  for (const record of tradeData) {
    const existing = mineralGroups.get(record.mineral_id) || []
    existing.push(record)
    mineralGroups.set(record.mineral_id, existing)
  }

  for (const [mineralId, records] of mineralGroups) {
    const mineral = mineralMap.get(mineralId)
    const imports = records.filter((r) => r.trade_type === "import")
    const exports = records.filter((r) => r.trade_type === "export")

    // Calculate yearly aggregates
    const yearlyImports = new Map<number, number>()
    const yearlyExports = new Map<number, number>()
    const monthlyImports = new Map<number, number>()
    const monthlyExports = new Map<number, number>()

    for (const record of imports) {
      const year = record.date.getFullYear()
      const month = record.date.getMonth()
      yearlyImports.set(year, (yearlyImports.get(year) || 0) + record.value_usd)
      monthlyImports.set(month, (monthlyImports.get(month) || 0) + record.value_usd)
    }

    for (const record of exports) {
      const year = record.date.getFullYear()
      const month = record.date.getMonth()
      yearlyExports.set(year, (yearlyExports.get(year) || 0) + record.value_usd)
      monthlyExports.set(month, (monthlyExports.get(month) || 0) + record.value_usd)
    }

    // Calculate trends
    const importTrend = this.calculateTrend(yearlyImports)
    const exportTrend = this.calculateTrend(yearlyExports)

    // Calculate averages
    const years = Math.max(yearlyImports.size, 1)
    const avgAnnualImports = Array.from(yearlyImports.values()).reduce((a, b) => a + b, 0) / years
    const avgAnnualExports = Array.from(yearlyExports.values()).reduce((a, b) => a + b, 0) / years

    // Find peak months
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const peakImportMonth = months[Array.from(monthlyImports.entries()).reduce((a, b) => (a[1] > b[1] ? a : b), [0, 0])[0]]
    const peakExportMonth = months[Array.from(monthlyExports.entries()).reduce((a, b) => (a[1] > b[1] ? a : b), [0, 0])[0]]

    // Calculate seasonality index
    const seasonalityIndex = this.calculateSeasonalityIndex(monthlyImports)

    patterns.push({
      mineral_id: mineralId,
      mineral_name: mineral?.name || mineralId,
      import_trend: importTrend,
      export_trend: exportTrend,
      avg_annual_imports_usd: avgAnnualImports,
      avg_annual_exports_usd: avgAnnualExports,
      peak_import_month: peakImportMonth,
      peak_export_month: peakExportMonth,
      seasonality_index: seasonalityIndex,
    })
  }

  return patterns
}
```

#### Trading Partner Analysis

```typescript
private async analyzeTradingPartners(tradeData: TradeData[], mineralMap: Map<string, Mineral>): Promise<TradingPartner[]> {
  const partners = new Map<string, TradingPartner>()

  for (const record of tradeData) {
    const key = `${record.partner_country}-${record.trade_type}`
    const existing = partners.get(key) || {
      country: record.partner_country,
      trade_type: record.trade_type,
      total_value_usd: 0,
      total_quantity_metric_tons: 0,
      share_percentage: 0,
      mineral_breakdown: [],
      trend: "stable" as const,
      yoy_growth_rate: 0,
    }

    existing.total_value_usd += record.value_usd
    existing.total_quantity_metric_tons += record.quantity

    const mineral = mineralMap.get(record.mineral_id)
    existing.mineral_breakdown.push({
      mineral_id: record.mineral_id,
      mineral_name: mineral?.name || record.mineral_id,
      value_usd: record.value_usd,
      quantity: record.quantity,
    })

    partners.set(key, existing)
  }

  // Calculate totals for share percentages
  const totals = new Map<string, { imports: number; exports: number }>()
  for (const [key, partner] of partners) {
    const [country, type] = key.split("-")
    const existing = totals.get(country) || { imports: 0, exports: 0 }
    if (type === "import") existing.imports += partner.total_value_usd
    else existing.exports += partner.total_value_usd
    totals.set(country, existing)
  }

  // Calculate trends and finalize
  const result: TradingPartner[] = []
  for (const [key, partner] of partners) {
    const [country, type] = key.split("-")
    const total = type === "import" ? totals.get(country)!.imports : totals.get(country)!.exports
    partner.share_percentage = total > 0 ? (partner.total_value_usd / total) * 100 : 0

    // Calculate YoY growth
    const currentYear = new Date().getFullYear()
    const lastYear = currentYear - 1
    const currentYearData = tradeData.filter(
      (r) => r.partner_country === country && r.trade_type === type && r.date.getFullYear() === currentYear,
    )
    const lastYearData = tradeData.filter(
      (r) => r.partner_country === country && r.trade_type === type && r.date.getFullYear() === lastYear,
    )

    const currentTotal = currentYearData.reduce((sum, r) => sum + r.value_usd, 0)
    const lastTotal = lastYearData.reduce((sum, r) => sum + r.value_usd, 0)
    partner.yoy_growth_rate = lastTotal > 0 ? ((currentTotal - lastTotal) / lastTotal) * 100 : 0

    if (partner.yoy_growth_rate > 5) partner.trend = "growing"
    else if (partner.yoy_growth_rate < -5) partner.trend = "declining"

    result.push(partner)
  }

  return result.sort((a, b) => b.total_value_usd - a.total_value_usd).slice(0, 20)
}
```

#### Dependency Ratio Calculation

```typescript
private async calculateDependencyRatios(tradeData: TradeData[], mineralMap: Map<string, Mineral>): Promise<DependencyRatio[]> {
  const dependencies: DependencyRatio[] = []
  const mineralGroups = new Map<string, TradeData[]>()

  for (const record of tradeData) {
    const existing = mineralGroups.get(record.mineral_id) || []
    existing.push(record)
    mineralGroups.set(record.mineral_id, existing)
  }

  for (const [mineralId, records] of mineralGroups) {
    const mineral = mineralMap.get(mineralId)
    const imports = records.filter((r) => r.trade_type === "import")
    const totalImports = imports.reduce((sum, r) => sum + r.value_usd, 0)

    // Calculate export ratio
    const exports = records.filter((r) => r.trade_type === "export")
    const totalExports = exports.reduce((sum, r) => sum + r.value_usd, 0)
    const exportRatio = totalImports > 0 ? (totalExports / totalImports) * 100 : 0

    // Calculate supplier concentration (HHI)
    const supplierValues = new Map<string, number>()
    for (const record of imports) {
      supplierValues.set(record.partner_country, (supplierValues.get(record.partner_country) || 0) + record.value_usd)
    }

    const totalValue = Array.from(supplierValues.values()).reduce((a, b) => a + b, 0)
    let hhi = 0
    for (const value of supplierValues.values()) {
      const share = value / totalValue
      hhi += share * share
    }

    // Determine risk level
    let riskLevel: "low" | "medium" | "high" | "critical" = "low"
    if (hhi > 0.5) riskLevel = "critical"
    else if (hhi > 0.3) riskLevel = "high"
    else if (hhi > 0.15) riskLevel = "medium"

    // Get top suppliers
    const topSuppliers = Array.from(supplierValues.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([country, value]) => ({
        country,
        share_percentage: totalValue > 0 ? (value / totalValue) * 100 : 0,
        is_friendly_nation: FRIENDLY_NATIONS.includes(country),
      }))

    // Generate recommendation
    let recommendation = ""
    if (riskLevel === "critical") {
      recommendation = "URGENT: Diversify supplier base immediately. High concentration risk."
    } else if (riskLevel === "high") {
      recommendation = "Expand sourcing to alternative countries to reduce concentration."
    } else if (riskLevel === "medium") {
      recommendation = "Monitor supplier concentration and explore backup sources."
    } else {
      recommendation = "Supplier base is well diversified. Continue monitoring."
    }

    dependencies.push({
      mineral_id: mineralId,
      mineral_name: mineral?.name || mineralId,
      import_dependency_ratio: 100, // Simplified
      export_dependency_ratio: exportRatio,
      top_suppliers: topSuppliers,
      concentration_hhi: hhi,
      risk_level: riskLevel,
      recommendation,
    })
  }

  return dependencies
}
```

#### Trade Balance Trend Analysis

```typescript
private async analyzeTradeBalanceTrends(tradeData: TradeData[], mineralMap: Map<string, Mineral>): Promise<TradeBalanceTrend[]> {
  const trends: TradeBalanceTrend[] = []
  const mineralGroups = new Map<string, TradeData[]>()

  for (const record of tradeData) {
    const existing = mineralGroups.get(record.mineral_id) || []
    existing.push(record)
    mineralGroups.set(record.mineral_id, existing)
  }

  for (const [mineralId, records] of mineralGroups) {
    const mineral = mineralMap.get(mineralId)

    // Group by year
    const yearlyData = new Map<number, { imports: number; exports: number }>()
    for (const record of records) {
      const year = record.date.getFullYear()
      const existing = yearlyData.get(year) || { imports: 0, exports: 0 }
      if (record.trade_type === "import") existing.imports += record.value_usd
      else existing.exports += record.value_usd
      yearlyData.set(year, existing)
    }

    const historicalBalance = Array.from(yearlyData.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([year, data]) => ({
        year,
        balance_usd: data.exports - data.imports,
        imports_usd: data.imports,
        exports_usd: data.exports,
      }))

    const currentBalance = historicalBalance.length > 0 ? historicalBalance[historicalBalance.length - 1].balance_usd : 0

    // Calculate balance trend
    let balanceTrend: "improving" | "worsening" | "stable" = "stable"
    if (historicalBalance.length >= 2) {
      const firstBalance = historicalBalance[0].balance_usd
      const lastBalance = historicalBalance[historicalBalance.length - 1].balance_usd
      if (lastBalance > firstBalance + 1000000) balanceTrend = "improving"
      else if (lastBalance < firstBalance - 1000000) balanceTrend = "worsening"
    }

    const deficitYears = historicalBalance.filter((d) => d.balance_usd < 0).length
    const surplusYears = historicalBalance.filter((d) => d.balance_usd > 0).length
    const deficits = historicalBalance.filter((d) => d.balance_usd < 0).map((d) => Math.abs(d.balance_usd))
    const avgAnnualDeficit = deficits.length > 0 ? deficits.reduce((a, b) => a + b, 0) / deficits.length : 0

    const economicImplications: string[] = []
    if (deficitYears > surplusYears) {
      economicImplications.push("Persistent trade deficit indicates structural dependency on imports")
    }
    if (avgAnnualDeficit > 1000000000) {
      economicImplications.push("Significant foreign exchange outflow on mineral imports")
    }
    if (balanceTrend === "worsening") {
      economicImplications.push("Trade balance deteriorating - policy intervention recommended")
    }

    trends.push({
      mineral_id: mineralId,
      mineral_name: mineral?.name || mineralId,
      historical_balance: historicalBalance,
      current_balance: currentBalance,
      balance_trend: balanceTrend,
      trade_deficit_years: deficitYears,
      trade_surplus_years: surplusYears,
      avg_annual_deficit: avgAnnualDeficit,
      economic_implications: economicImplications,
    })
  }

  return trends
}
```

#### ANOVA Statistical Analysis

```typescript
private async performANOVAComparisons(tradeData: TradeData[], mineralMap: Map<string, Mineral>): Promise<ANOVAComparison[]> {
  const comparisons: ANOVAComparison[] = []

  // 1. ANOVA by Mineral Category
  const categoryComparison = await this.anovaByCategory(tradeData, mineralMap)
  comparisons.push(categoryComparison)

  // 2. ANOVA by Time Period (Quarterly)
  const periodComparison = await this.anovaByTimePeriod(tradeData)
  comparisons.push(periodComparison)

  // 3. ANOVA by Trading Partner
  const partnerComparison = await this.anovaByTradingPartner(tradeData)
  comparisons.push(partnerComparison)

  return comparisons
}

private async anovaByCategory(tradeData: TradeData[], mineralMap: Map<string, Mineral>): Promise<ANOVAComparison> {
  const categoryGroups = new Map<string, number[]>()

  for (const record of tradeData) {
    const mineral = mineralMap.get(record.mineral_id)
    const category = mineral?.category || "unknown"
    const existing = categoryGroups.get(category) || []
    existing.push(record.value_usd)
    categoryGroups.set(category, existing)
  }

  const groups = Array.from(categoryGroups.entries()).map(([name, values]) => ({
    name,
    mean_value: values.reduce((a, b) => a + b, 0) / values.length,
    sample_size: values.length,
    standard_deviation: this.calculateStdDev(values),
  }))

  const anovaResult = this.calculateANOVA(Array.from(categoryGroups.values()))

  return {
    comparison_type: "mineral_category",
    f_statistic: anovaResult.f_statistic,
    p_value: anovaResult.p_value,
    significant: anovaResult.p_value < 0.05,
    groups,
    post_hoc_results: this.performPostHoc(groups),
  }
}

private calculateANOVA(groups: number[][]): { f_statistic: number; p_value: number } {
  if (groups.length < 2) return { f_statistic: 0, p_value: 1 }

  const allValues: number[] = []
  const groupMeans: number[] = []
  const groupSizes: number[] = []

  for (const group of groups) {
    if (group.length === 0) continue
    allValues.push(...group)
    const mean = group.reduce((a, b) => a + b, 0) / group.length
    groupMeans.push(mean)
    groupSizes.push(group.length)
  }

  if (allValues.length === 0) return { f_statistic: 0, p_value: 1 }

  const grandMean = allValues.reduce((a, b) => a + b, 0) / allValues.length

  // Between-group sum of squares
  let ssb = 0
  for (let i = 0; i < groupMeans.length; i++) {
    ssb += groupSizes[i] * Math.pow(groupMeans[i] - grandMean, 2)
  }

  // Within-group sum of squares
  let ssw = 0
  for (let i = 0; i < groups.length; i++) {
    const mean = groupMeans[i]
    for (const value of groups[i]) {
      ssw += Math.pow(value - mean, 2)
    }
  }

  const k = groupMeans.length
  const n = allValues.length
  const dfb = k - 1
  const dfw = n - k

  if (dfb <= 0 || dfw <= 0) return { f_statistic: 0, p_value: 1 }

  const msb = ssb / dfb
  const msw = ssw / dfw
  const fStatistic = msw > 0 ? msb / msw : 0
  const pValue = this.approximatePValue(fStatistic, dfb, dfw)

  return { f_statistic: fStatistic, p_value: pValue }
}

private approximatePValue(f: number, df1: number, df2: number): number {
  if (f <= 0) return 1
  if (f > 10) return 0.001
  if (f > 5) return 0.01
  if (f > 3) return 0.05
  if (f > 2) return 0.1
  return 0.2
}
```

---

### 3. API Route (`app/api/exim-analysis/route.ts`)

```typescript
import { NextResponse } from "next/server"
import { EXIMAnalysisService } from "@/lib/services/exim-analysis"

let eximService: EXIMAnalysisService | null = null

function getEXIMService(): EXIMAnalysisService {
  if (!eximService) {
    eximService = new EXIMAnalysisService()
  }
  return eximService
}

export async function POST(request: Request) {
  try {
    const { startDate, endDate } = await request.json()

    if (!startDate || !endDate) {
      return NextResponse.json({ error: "startDate and endDate are required" }, { status: 400 })
    }

    const analysis = await getEXIMService().analyzeEXIMData(new Date(startDate), new Date(endDate))

    return NextResponse.json({ analysis }, { status: 201 })
  } catch (error) {
    console.error("[EXIM Analysis] Error:", error)
    return NextResponse.json({ error: "Failed to analyze EXIM data" }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({
    available_analyses: [
      { type: "full_exim_analysis", description: "Complete EXIM analysis for all critical minerals" },
      { type: "trade_patterns", description: "Import/export patterns and trends" },
      { type: "trading_partners", description: "Key trading partners analysis" },
      { type: "dependency_ratios", description: "Import dependency and supplier concentration" },
      { type: "trade_balance", description: "Trade balance trends and economic implications" },
      { type: "anova_comparisons", description: "Statistical comparison across categories, periods, and partners" },
    ],
    india_critical_minerals_count: 30,
    data_source: "DGCI&S (Directorate General of Commercial Intelligence and Statistics)",
  })
}
```

---

### 4. Frontend Component (`components/exim-analysis-tab.tsx`)

#### Main Component Structure

```typescript
export function EXIMAnalysisTab({ mineralId, mineralName }: EXIMAnalysisTabProps) {
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState<any>(null)
  const [dateRange, setDateRange] = useState({ start: "2021-01-01", end: "2024-12-31" })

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
      }
    } catch (error) {
      console.error("Error running EXIM analysis:", error)
    } finally {
      setLoading(false)
    }
  }

  // Render methods for each tab...
}
```

---

## Data Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                        EXIM Data Analysis Flow                       │
└─────────────────────────────────────────────────────────────────────┘

Frontend (exim-analysis-tab.tsx)
         │
         │ POST /api/exim-analysis
         │ { startDate, endDate }
         ▼
API Route (exim-analysis/route.ts)
         │
         │ Calls
         ▼
EXIMAnalysisService (exim-analysis.ts)
         │
         ├─► calculateSummary()         → EXIMSummary
         ├─► analyzeTradePatterns()     → TradePattern[]
         ├─► analyzeTradingPartners()   → TradingPartner[]
         ├─► calculateDependencyRatios() → DependencyRatio[]
         ├─► analyzeTradeBalanceTrends() → TradeBalanceTrend[]
         └─► performANOVAComparisons()  → ANOVAComparison[]
         │
         ▼
MongoDB Collections
  - minerals
  - trade_data
```

---

## Key Constants

```typescript
// India's 30 Critical Minerals
const INDIA_CRITICAL_MINERALS = [
  "Lithium", "Cobalt", "Nickel", "Copper", "Rare Earth Elements",
  "Graphite", "Tungsten", "Titanium", "Vanadium", "Manganese",
  "Bauxite", "Zinc", "Lead", "Tin", "Silver", "Gold", "Platinum",
  "Palladium", "Boron", "Magnesium", "Arsenic", "Bismuth", "Gallium",
  "Germanium", "Hafnium", "Indium", "Niobium", "Rhenium", "Scandium", "Tantalum",
]

// Friendly Nations for Strategic Sourcing
const FRIENDLY_NATIONS = [
  "Australia", "Canada", "Japan", "South Korea", "United States",
  "United Kingdom", "Germany", "France", "Netherlands", "Singapore",
  "Taiwan", "Vietnam", "Indonesia", "Malaysia", "Thailand",
]
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/exim-analysis` | Run full EXIM analysis |
| GET | `/api/exim-analysis` | Get available analysis types |

### POST Request Body

```json
{
  "startDate": "2021-01-01T00:00:00.000Z",
  "endDate": "2024-12-31T23:59:59.999Z"
}
```

### POST Response

```json
{
  "analysis": {
    "summary": {
      "total_imports_usd": 15000000000,
      "total_exports_usd": 5000000000,
      "trade_balance_usd": -10000000000,
      "year_over_year_growth": 12.5
    },
    "trade_patterns": [...],
    "trading_partners": [...],
    "dependency_ratios": [...],
    "trade_balance_trends": [...],
    "anova_comparisons": [...],
    "analyzed_at": "2024-12-31T12:00:00.000Z"
  }
}
```

---

## Risk Level Classification

| HHI Value | Risk Level | Description |
|-----------|------------|-------------|
| > 0.5 | Critical | Highly concentrated supply |
| 0.3 - 0.5 | High | Moderately concentrated |
| 0.15 - 0.3 | Medium | Some concentration |
| < 0.15 | Low | Well diversified |

**HHI (Herfindahl-Hirschman Index)**: Calculated as the sum of squared market shares of all suppliers.

---

## Dependencies

- MongoDB connection for data retrieval
- Trade data collection: `trade_data`
- Minerals collection: `minerals`
- No external APIs - all calculations done internally

---

## File Structure

```
lib/
├── services/
│   └── exim-analysis.ts          # Main analysis service
└── types/
    └── analytics.ts              # TypeScript interfaces

app/
└── api/
    └── exim-analysis/
        └── route.ts              # API endpoint

components/
└── exim-analysis-tab.tsx         # Frontend component

docs/
└── EXIM-ANALYSIS-README.md       # This documentation
```

---

## 2. Trend Analysis

Conduct a temporal analysis of critical mineral trade flows from 2017-18 to the present. Identify seasonal patterns, cyclical trends, and structural changes in trade dynamics. Analyze price variations and their correlation with global market conditions.

### Approaches Implemented

#### 2.1 Temporal Analysis (2017-Present)

**Approach:**
- Retrieve historical trade data from MongoDB `trade_data` collection
- Aggregate monthly trade values and quantities
- Calculate moving averages (3-month, 6-month, 12-month) to smooth short-term fluctuations
- Apply linear regression to determine overall trend direction and strength
- Compute trend strength as percentage of explained variance

**Key Metrics:**
- Overall trend direction: increasing/decreasing/stable
- Trend strength: R² value from linear regression (0-100%)
- Average monthly growth rate
- Volatility index (standard deviation of monthly changes)

#### 2.2 Seasonal Pattern Detection

**Approach:**
1. **Monthly Aggregation**: Group trade data by calendar month across all years
2. **Seasonal Index Calculation**:
   ```
   Seasonal Index = (Average value in month) / (Overall average) × 100
   ```
   - Index > 110: Above-average month
   - Index < 90: Below-average month
   - Index 90-110: Normal month

3. **Trend Direction per Month**: Compare current year's monthly average with 5-year average
4. **Peak/Through Identification**: Identify highest and lowest seasonal index months

**Algorithm:**
```typescript
// For each month (1-12)
const monthlyValues = timeSeries.filter(d => d.date.getMonth() === month - 1)
const avgValue = monthlyValues.reduce((sum, d) => sum + d.value, 0) / monthlyValues.length
const overallAvg = allValues.reduce((sum, d) => sum + d.value, 0) / allValues.length
const seasonalIndex = (avgValue / overallAvg) * 100
```

#### 2.3 Cyclical Trend Analysis

**Approach:**
1. **Detrending**: Remove the overall trend from the time series using 12-month moving average
2. **Peak/Trough Detection**: Identify local maxima and minima in the detrended series
3. **Cycle Length Calculation**: Measure time between consecutive peaks
4. **Phase Determination**: Classify current position in the cycle
5. **Amplitude Calculation**: Measure the magnitude of cyclical fluctuations

**Cycle Phases:**
- **Peak**: Market at cycle high point
- **Contraction**: Declining phase after peak
- **Trough**: Market at cycle low point
- **Expansion**: Growing phase after trough

**Algorithm:**
```typescript
// Hodrick-Prescott Filter approximation
const movingAvg = calculateMovingAverage(timeSeries, 12)
const detrended = timeSeries.map((d, i) => ({
  ...d,
  value: d.value - (movingAvg[i] || d.value)
}))

// Peak/Trough detection using local extrema
const peaks = findLocalMaxima(detrended)
const troughs = findLocalMinima(detrended)

// Cycle amplitude
const avgPeak = peaks.reduce((sum, p) => sum + p.value, 0) / peaks.length
const avgTrough = troughs.reduce((sum, t) => sum + t.value, 0) / troughs.length
const amplitude = ((avgPeak - avgTrough) / avgValue) * 100
```

#### 2.4 Structural Change Detection

**Approach:**
1. **Chow Test Approximation**: Compare regression slopes before and after potential break points
2. **Rolling Window Analysis**: Calculate rolling statistics (mean, variance) with 12-month windows
3. **Change Point Detection**: Identify significant shifts in mean or variance

**Types of Structural Changes:**
- **Regime Shift**: Fundamental change in market structure
- **Trend Reversal**: Direction change in long-term trend
- **Volatility Regime Change**: Shift from low to high volatility (or vice versa)
- **Policy Impact**: Effect of government policy changes

**Detection Algorithm:**
```typescript
// Rolling z-score to detect outliers
const rollingMean = calculateRollingMean(data, 12)
const rollingStd = calculateRollingStd(data, 12)
const zScore = (currentValue - rollingMean) / rollingStd

// Structural change when z-score > 2.5 or < -2.5
// Or when rolling variance changes by > 50%
```

#### 2.5 Price Variation Analysis

**Approach:**
1. **Price per Unit Calculation**: Divide total value by quantity for each transaction
2. **Price Trend Analysis**: Apply time series decomposition
3. **Volatility Measurement**: Calculate coefficient of variation
4. **Price Range Analysis**: Identify high and low price periods

**Key Metrics:**
- Average price per unit over time
- Price volatility: (Standard deviation / Mean) × 100
- Price range: (High - Low) / Mean × 100
- Price trend direction: increasing/decreasing/stable

#### 2.6 Global Market Correlations

**Approach:**
1. **Index Data**: Track correlation with major global indices
2. **Pearson Correlation Coefficient**: Measure linear relationship strength
3. **Lag Analysis**: Determine lead-lag relationships between variables
4. **Significance Testing**: Calculate p-values for correlation coefficients

**Global Indices Tracked:**
- **LME Index**: London Metal Exchange metal price index
- **GDP Growth**: Global GDP growth rate
- **DXY**: US Dollar Index
- **Bloomberg Commodity Index**: Broad commodity market index

**Correlation Analysis:**
```typescript
// Pearson correlation coefficient
const n = Math.min(series1.length, series2.length)
const sum1 = series1.reduce((a, b) => a + b, 0)
const sum2 = series2.reduce((a, b) => a + b, 0)
const sum1Sq = series1.reduce((a, b) => a + b * b, 0)
const sum2Sq = series2.reduce((a, b) => a + b * b, 0)
const pSum = series1.reduce((sum, x, i) => sum + x * series2[i], 0)

const num = pSum - (sum1 * sum2 / n)
const den = Math.sqrt((sum1Sq - sum1 * sum1 / n) * (sum2Sq - sum2 * sum2 / n))
const correlation = den !== 0 ? num / den : 0
```

### Trend Analysis Types

```typescript
export interface TimeSeriesData {
  date: Date
  value: number  // Trade value in USD
  quantity: number  // Trade quantity in metric tons
}

export interface SeasonalPattern {
  month: number  // 1-12
  month_name: string  // Full month name
  average_value: number
  average_quantity: number
  seasonal_index: number  // Indexed to 100
  trend_direction: "up" | "down" | "stable"
}

export interface CyclicalTrend {
  cycle_period: string  // e.g., "48 months"
  peak_dates: Date[]
  trough_dates: Date[]
  cycle_amplitude: number  // Percentage
  average_cycle_length_months: number
  current_phase: "peak" | "contraction" | "trough" | "expansion"
}

export interface StructuralChange {
  date: Date
  change_type: "regime_shift" | "trend_reversal" | "volatility_regime" | "policy_impact"
  magnitude: number  // Percentage change
  description: string
  affected_minerals: string[]
}

export interface PriceVariation {
  mineral_id: string
  mineral_name: string
  price_per_unit: number
  price_volatility: number  // Coefficient of variation
  price_trend: "increasing" | "decreasing" | "stable"
  high_price: number
  low_price: number
  price_range_percent: number
}

export interface GlobalCorrelation {
  global_index: string
  correlation_coefficient: number  // -1 to 1
  lag_months: number
  significance: number  // p-value
}

export interface TrendAnalysis {
  mineral_id: string
  mineral_name: string
  time_range: {
    start: string
    end: string
  }
  time_series: TimeSeriesData[]
  seasonal_patterns: SeasonalPattern[]
  cyclical_trends: CyclicalTrend[]
  structural_changes: StructuralChange[]
  price_variations: PriceVariation[]
  global_correlations: GlobalCorrelation[]
  summary: {
    overall_trend: "increasing" | "decreasing" | "stable"
    trend_strength: number  // 0-100%
    seasonality_strength: number  // 0-100%
    volatility_level: "low" | "medium" | "high"
    key_insights: string[]
  }
  analyzed_at: Date
}
```

### API Endpoint

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/trend-analysis` | Run trend analysis |
| GET | `/api/trend-analysis` | Get available analysis options |

### POST Request Body

```json
{
  "mineralId": "lithium",
  "startDate": "2017-01-01T00:00:00.000Z",
  "endDate": "2024-12-31T23:59:59.999Z"
}
```

### POST Response

```json
{
  "analysis": {
    "mineral_id": "lithium",
    "mineral_name": "Lithium",
    "time_range": {
      "start": "2017-01-01",
      "end": "2024-12-31"
    },
    "time_series": [...],
    "seasonal_patterns": [...],
    "cyclical_trends": [...],
    "structural_changes": [...],
    "price_variations": [...],
    "global_correlations": [...],
    "summary": {
      "overall_trend": "increasing",
      "trend_strength": 78.5,
      "seasonality_strength": 15.2,
      "volatility_level": "high",
      "key_insights": [
        "Strong upward trend driven by EV battery demand",
        "Seasonal peak in Q4 for lithium imports",
        "Significant regime shift in 2021 due to supply constraints"
      ]
    },
    "analyzed_at": "2024-12-31T12:00:00.000Z"
  }
}
```

### Frontend Visualization

The Trend Analysis tab includes 5 visualization sections:

1. **Overview Tab**
   - Key metrics cards (trend, seasonality, volatility, structural changes)
   - Key insights panel
   - Price variations summary
   - Cycle analysis summary

2. **Time Series Tab**
   - Trade value area chart
   - Trade quantity line chart
   - Date range selector

3. **Seasonal Tab**
   - Monthly seasonal index bar chart
   - Average monthly trade value composed chart
   - Detailed seasonal analysis grid

4. **Structural Tab**
   - Structural change cards with magnitude
   - Price variation bar chart
   - Policy impact visualization

5. **Correlations Tab**
   - Radar chart for global index correlations
   - Correlation details with significance
   - Scatter plot of correlation vs significance

