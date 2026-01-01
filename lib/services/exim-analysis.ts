import { getDatabase } from "../mongodb"
import type {
  EXIMSummary,
  TradePattern,
  TradingPartner,
  DependencyRatio,
  TradeBalanceTrend,
  ANOVAComparison,
  EXIMAnalysis,
} from "../types/analytics"
import type { TradeData, Mineral } from "../types/mineral"

// India's critical minerals list
const INDIA_CRITICAL_MINERALS = [
  "Lithium",
  "Cobalt",
  "Nickel",
  "Copper",
  "Rare Earth Elements",
  "Graphite",
  "Tungsten",
  "Titanium",
  "Vanadium",
  "Manganese",
  "Bauxite",
  "Zinc",
  "Lead",
  "Tin",
  "Silver",
  "Gold",
  "Platinum",
  "Palladium",
  "Boron",
  "Magnesium",
  "Arsenic",
  "Bismuth",
  "Gallium",
  "Germanium",
  "Hafnium",
  "Indium",
  "Niobium",
  "Rhenium",
  "Scandium",
  "Tantalum",
]

// Friendly nations for strategic sourcing
const FRIENDLY_NATIONS = [
  "Australia",
  "Canada",
  "Japan",
  "South Korea",
  "United States",
  "United Kingdom",
  "Germany",
  "France",
  "Netherlands",
  "Singapore",
  "Taiwan",
  "Vietnam",
  "Indonesia",
  "Malaysia",
  "Thailand",
]

export class EXIMAnalysisService {
  /**
   * Perform comprehensive EXIM Data Analysis for India's critical minerals
   */
  async analyzeEXIMData(startDate: Date, endDate: Date): Promise<EXIMAnalysis> {
    const db = await getDatabase()

    // Get all minerals
    const minerals = await db.collection<Mineral>("minerals").find({}).toArray()
    const mineralMap = new Map(minerals.map((m) => [m._id!.toString(), m]))

    // Get all trade data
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

    const analysis: EXIMAnalysis = {
      summary,
      trade_patterns: tradePatterns,
      trading_partners: tradingPartners,
      dependency_ratios: dependencyRatios,
      trade_balance_trends: tradeBalanceTrends,
      anova_comparisons: anovaComparisons,
      analyzed_at: new Date(),
    }

    // Store analysis result
    await db.collection("exim_analysis").insertOne(analysis)

    return analysis
  }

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
      period: {
        start: startDate,
        end: endDate,
      },
      year_over_year_growth: yoyGrowth,
    }
  }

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

    // Sort by value and return top 20
    return result.sort((a, b) => b.total_value_usd - a.total_value_usd).slice(0, 20)
  }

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

      // Calculate import dependency (simplified - assumes imports = consumption)
      const totalImports = imports.reduce((sum, r) => sum + r.value_usd, 0)
      const importDependency = 100 // Simplified: 100% import dependency for now

      // Calculate export ratio (simplified)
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
        import_dependency_ratio: importDependency,
        export_dependency_ratio: exportRatio,
        top_suppliers: topSuppliers,
        concentration_hhi: hhi,
        risk_level: riskLevel,
        recommendation,
      })
    }

    return dependencies
  }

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

      // Calculate current balance
      const currentBalance = historicalBalance.length > 0 ? historicalBalance[historicalBalance.length - 1].balance_usd : 0

      // Calculate balance trend
      let balanceTrend: "improving" | "worsening" | "stable" = "stable"
      if (historicalBalance.length >= 2) {
        const firstBalance = historicalBalance[0].balance_usd
        const lastBalance = historicalBalance[historicalBalance.length - 1].balance_usd
        if (lastBalance > firstBalance + 1000000) balanceTrend = "improving"
        else if (lastBalance < firstBalance - 1000000) balanceTrend = "worsening"
      }

      // Count deficit vs surplus years
      const deficitYears = historicalBalance.filter((d) => d.balance_usd < 0).length
      const surplusYears = historicalBalance.filter((d) => d.balance_usd > 0).length

      // Calculate average annual deficit
      const deficits = historicalBalance.filter((d) => d.balance_usd < 0).map((d) => Math.abs(d.balance_usd))
      const avgAnnualDeficit = deficits.length > 0 ? deficits.reduce((a, b) => a + b, 0) / deficits.length : 0

      // Generate economic implications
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
      if (deficitYears === 0) {
        economicImplications.push("Trade surplus maintained - favorable for foreign exchange reserves")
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

  private async performANOVAComparisons(tradeData: TradeData[], mineralMap: Map<string, Mineral>): Promise<ANOVAComparison[]> {
    const comparisons: ANOVAComparison[] = []

    // 1. ANOVA by Mineral Category
    const categoryComparison = await this.anovaByCategory(tradeData, mineralMap)
    comparisons.push(categoryComparison)

    // 2. ANOVA by Time Period (Quarterly)
    const periodComparison = await this.anovaByTimePeriod(tradeData)
    comparisons.push(periodComparison)

    // 3. ANOVA by Trading Partner (Top partners)
    const partnerComparison = await this.anovaByTradingPartner(tradeData)
    comparisons.push(partnerComparison)

    return comparisons
  }

  private async anovaByCategory(tradeData: TradeData[], mineralMap: Map<string, Mineral>): Promise<ANOVAComparison> {
    // Group by category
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

  private async anovaByTimePeriod(tradeData: TradeData[]): Promise<ANOVAComparison> {
    // Group by quarter
    const quarterGroups = new Map<string, number[]>()

    for (const record of tradeData) {
      const quarter = `Q${Math.ceil((record.date.getMonth() + 1) / 3)}-${record.date.getFullYear()}`
      const existing = quarterGroups.get(quarter) || []
      existing.push(record.value_usd)
      quarterGroups.set(quarter, existing)
    }

    const groups = Array.from(quarterGroups.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-8) // Last 8 quarters
      .map(([name, values]) => ({
        name,
        mean_value: values.reduce((a, b) => a + b, 0) / values.length,
        sample_size: values.length,
        standard_deviation: this.calculateStdDev(values),
      }))

    const anovaResult = this.calculateANOVA(Array.from(quarterGroups.values()).slice(-8))

    return {
      comparison_type: "time_period",
      f_statistic: anovaResult.f_statistic,
      p_value: anovaResult.p_value,
      significant: anovaResult.p_value < 0.05,
      groups,
    }
  }

  private async anovaByTradingPartner(tradeData: TradeData[]): Promise<ANOVAComparison> {
    // Get top 5 trading partners
    const partnerValues = new Map<string, number>()
    for (const record of tradeData) {
      partnerValues.set(record.partner_country, (partnerValues.get(record.partner_country) || 0) + record.value_usd)
    }

    const topPartners = Array.from(partnerValues.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name]) => name)

    const partnerGroups = new Map<string, number[]>()
    for (const record of tradeData) {
      if (topPartners.includes(record.partner_country)) {
        const existing = partnerGroups.get(record.partner_country) || []
        existing.push(record.value_usd)
        partnerGroups.set(record.partner_country, existing)
      }
    }

    const groups = Array.from(partnerGroups.entries()).map(([name, values]) => ({
      name,
      mean_value: values.reduce((a, b) => a + b, 0) / values.length,
      sample_size: values.length,
      standard_deviation: this.calculateStdDev(values),
    }))

    const anovaResult = this.calculateANOVA(Array.from(partnerGroups.values()))

    return {
      comparison_type: "trading_partner",
      f_statistic: anovaResult.f_statistic,
      p_value: anovaResult.p_value,
      significant: anovaResult.p_value < 0.05,
      groups,
    }
  }

  private calculateANOVA(groups: number[][]): { f_statistic: number; p_value: number } {
    if (groups.length < 2) return { f_statistic: 0, p_value: 1 }

    // Flatten and calculate grand mean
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

    // Simplified p-value approximation
    const pValue = this.approximatePValue(fStatistic, dfb, dfw)

    return { f_statistic: fStatistic, p_value: pValue }
  }

  private approximatePValue(f: number, df1: number, df2: number): number {
    if (f <= 0) return 1
    // Simplified approximation for demonstration
    if (f > 10) return 0.001
    if (f > 5) return 0.01
    if (f > 3) return 0.05
    if (f > 2) return 0.1
    return 0.2
  }

  private performPostHoc(groups: Array<{ name: string; mean_value: number; sample_size: number; standard_deviation: number }>): Array<{
    pair: string
    mean_difference: number
    significant: boolean
  }> {
    const results: Array<{ pair: string; mean_difference: number; significant: boolean }> = []

    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const diff = Math.abs(groups[i].mean_value - groups[j].mean_value)
        results.push({
          pair: `${groups[i].name} vs ${groups[j].name}`,
          mean_difference: diff,
          significant: diff > 1000000, // Simplified threshold
        })
      }
    }

    return results
  }

  private calculateTrend(yearlyData: Map<number, number>): "increasing" | "decreasing" | "stable" {
    if (yearlyData.size < 2) return "stable"

    const sorted = Array.from(yearlyData.entries()).sort((a, b) => a[0] - b[0])
    const values = sorted.map(([, v]) => v)

    const firstHalf = values.slice(0, Math.floor(values.length / 2))
    const secondHalf = values.slice(Math.floor(values.length / 2))

    const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length
    const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length

    const growthRate = avgFirst > 0 ? ((avgSecond - avgFirst) / avgFirst) * 100 : 0

    if (growthRate > 10) return "increasing"
    if (growthRate < -10) return "decreasing"
    return "stable"
  }

  private calculateSeasonalityIndex(monthlyData: Map<number, number>): number {
    if (monthlyData.size < 12) return 0

    const values = Array.from(monthlyData.values())
    const overallAvg = values.reduce((a, b) => a + b, 0) / values.length
    if (overallAvg === 0) return 0

    const variance = values.reduce((sum, v) => sum + Math.pow(v - overallAvg, 2), 0) / values.length
    const stdDev = Math.sqrt(variance)

    return overallAvg > 0 ? (stdDev / overallAvg) * 100 : 0
  }

  private calculateStdDev(values: number[]): number {
    if (values.length === 0) return 0
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    const squaredDiffs = values.map((v) => Math.pow(v - mean, 2))
    return Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / values.length)
  }
}

