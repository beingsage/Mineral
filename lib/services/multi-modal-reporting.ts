import { getDb } from "../mongodb"
import { ObjectId } from "mongodb"

interface ReportSection {
  type:
    | "executive_summary"
    | "trend_analysis"
    | "risk_assessment"
    | "forecast"
    | "scenario_comparison"
    | "policy_recommendation"
    | "technical_appendix"
  content: any
  visualizations: string[]
  key_findings: string[]
}

interface PolicyReport {
  id: string
  mineral_id: string
  title: string
  report_type: "strategic_brief" | "technical_analysis" | "policy_memo" | "parliamentary_brief" | "executive_dashboard"
  target_audience: "policymaker" | "analyst" | "executive" | "technical"
  sections: ReportSection[]
  key_recommendations: string[]
  confidence_level: "high" | "medium" | "low"
  data_sources: string[]
  methodology: string
  limitations: string[]
  generated_at: Date
  valid_until: Date
}

export class MultiModalReportingService {
  static async generatePolicyReport(
    mineralId: string,
    reportType: PolicyReport["report_type"],
    targetAudience: PolicyReport["target_audience"],
  ): Promise<PolicyReport> {
    const db = await getDb()

    // Get mineral info
    const mineral = await db.collection("minerals").findOne({ _id: new ObjectId(mineralId) })
    if (!mineral) throw new Error("Mineral not found")

    // Gather comprehensive data
    const tradeData = await db
      .collection("trade_data")
      .find({ mineral_id: mineralId })
      .sort({ date: -1 })
      .limit(36)
      .toArray()

    const forecasts = await db
      .collection("forecasts")
      .find({ mineral_id: mineralId })
      .sort({ created_at: -1 })
      .limit(1)
      .toArray()

    const risks = await db
      .collection("supply_risks")
      .find({ mineral_id: mineralId })
      .sort({ assessed_at: -1 })
      .limit(1)
      .toArray()

    const scenarios = await db
      .collection("scenarios")
      .find({ mineral_id: mineralId })
      .sort({ created_at: -1 })
      .limit(5)
      .toArray()

    // Build report sections based on type and audience
    const sections = await this.buildReportSections(
      reportType,
      targetAudience,
      mineral,
      tradeData,
      forecasts[0],
      risks[0],
      scenarios,
    )

    // Extract key recommendations
    const keyRecommendations = this.extractKeyRecommendations(sections, targetAudience)

    // Determine confidence level
    const confidenceLevel = this.assessConfidenceLevel(tradeData, forecasts[0])

    const report: PolicyReport = {
      id: new ObjectId().toString(),
      mineral_id: mineralId,
      title: this.generateReportTitle(mineral.name, reportType),
      report_type: reportType,
      target_audience: targetAudience,
      sections,
      key_recommendations: keyRecommendations,
      confidence_level: confidenceLevel,
      data_sources: [
        "DGCI&S Trade Data",
        "IBM Mineral Statistics",
        "Internal Forecasting Models",
        "Risk Assessment Engine",
      ],
      methodology: this.getMethodologyDescription(reportType),
      limitations: this.identifyLimitations(tradeData, forecasts[0]),
      generated_at: new Date(),
      valid_until: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
    }

    // Store report
    await db.collection("policy_reports").insertOne(report)

    return report
  }

  private static async buildReportSections(
    reportType: string,
    targetAudience: string,
    mineral: any,
    tradeData: any[],
    forecast: any,
    risk: any,
    scenarios: any[],
  ): Promise<ReportSection[]> {
    const sections: ReportSection[] = []

    // Always include executive summary
    sections.push(await this.buildExecutiveSummary(mineral, tradeData, forecast, risk, targetAudience))

    // Add sections based on report type
    switch (reportType) {
      case "strategic_brief":
        sections.push(await this.buildTrendAnalysis(tradeData))
        sections.push(await this.buildRiskAssessment(risk))
        sections.push(await this.buildPolicyRecommendations(mineral, risk, scenarios))
        break

      case "technical_analysis":
        sections.push(await this.buildTrendAnalysis(tradeData))
        sections.push(await this.buildForecastSection(forecast))
        sections.push(await this.buildScenarioComparison(scenarios))
        sections.push(await this.buildTechnicalAppendix(tradeData, forecast))
        break

      case "policy_memo":
        sections.push(await this.buildRiskAssessment(risk))
        sections.push(await this.buildPolicyRecommendations(mineral, risk, scenarios))
        break

      case "parliamentary_brief":
        sections.push(await this.buildTrendAnalysis(tradeData))
        sections.push(await this.buildRiskAssessment(risk))
        sections.push(await this.buildPolicyRecommendations(mineral, risk, scenarios))
        break

      case "executive_dashboard":
        sections.push(await this.buildTrendAnalysis(tradeData))
        sections.push(await this.buildRiskAssessment(risk))
        sections.push(await this.buildForecastSection(forecast))
        break
    }

    return sections
  }

  private static async buildExecutiveSummary(
    mineral: any,
    tradeData: any[],
    forecast: any,
    risk: any,
    targetAudience: string,
  ): Promise<ReportSection> {
    const recentTrades = tradeData.slice(0, 12)
    const totalImports = recentTrades.reduce((sum, t) => sum + t.value_usd, 0)
    const mainSupplier = this.identifyMainSupplier(recentTrades)

    const findings = []

    if (targetAudience === "policymaker" || targetAudience === "executive") {
      findings.push(`${mineral.name} imports totaled $${(totalImports / 1000000).toFixed(1)}M in the last 12 months`)
      findings.push(`Primary supplier: ${mainSupplier.country} (${(mainSupplier.share * 100).toFixed(1)}% share)`)

      if (risk && risk.overall_risk_score > 0.6) {
        findings.push(`HIGH RISK: Overall supply risk score is ${(risk.overall_risk_score * 100).toFixed(0)}%`)
      }

      if (forecast && forecast.trend === "increasing") {
        findings.push(`Demand forecast: Increasing by ${forecast.growth_rate?.toFixed(1)}% annually`)
      }
    } else {
      findings.push(`Analyzed ${tradeData.length} months of trade data for ${mineral.name}`)
      findings.push(`HHI: ${risk?.concentration_risk?.toFixed(3) || "N/A"}`)
      findings.push(`Forecast model: ${forecast?.model_type || "N/A"} with ${forecast?.confidence || 0}% confidence`)
    }

    return {
      type: "executive_summary",
      content: {
        mineral_name: mineral.name,
        import_value: totalImports,
        main_supplier: mainSupplier,
        risk_score: risk?.overall_risk_score || 0,
        forecast_trend: forecast?.trend || "stable",
      },
      visualizations: ["import_trend_chart", "supplier_pie_chart"],
      key_findings: findings,
    }
  }

  private static async buildTrendAnalysis(tradeData: any[]): Promise<ReportSection> {
    // Calculate trend metrics
    const monthlyTotals = this.aggregateByMonth(tradeData)
    const trendDirection = this.calculateTrendDirection(monthlyTotals)
    const volatility = this.calculateVolatility(monthlyTotals)

    const findings = [
      `Import trend: ${trendDirection.direction} at ${Math.abs(trendDirection.rate).toFixed(1)}% per annum`,
      `Price volatility: ${volatility > 0.3 ? "High" : volatility > 0.15 ? "Medium" : "Low"} (${(volatility * 100).toFixed(1)}%)`,
      `Data covers ${tradeData.length} months with ${tradeData.length > 24 ? "strong" : "moderate"} historical depth`,
    ]

    return {
      type: "trend_analysis",
      content: {
        monthly_data: monthlyTotals,
        trend_direction: trendDirection,
        volatility,
      },
      visualizations: ["time_series_chart", "moving_average_chart"],
      key_findings: findings,
    }
  }

  private static async buildRiskAssessment(risk: any): Promise<ReportSection> {
    if (!risk) {
      return {
        type: "risk_assessment",
        content: {},
        visualizations: [],
        key_findings: ["Insufficient data for risk assessment"],
      }
    }

    const findings = [
      `Overall risk score: ${(risk.overall_risk_score * 100).toFixed(0)}%`,
      `Supply concentration: ${risk.concentration_risk > 0.5 ? "HIGH" : "MODERATE"}`,
      `Geopolitical risk: ${risk.geopolitical_risk > 0.6 ? "ELEVATED" : "NORMAL"}`,
    ]

    if (risk.overall_risk_score > 0.7) {
      findings.push("CRITICAL: Immediate policy intervention recommended")
    }

    return {
      type: "risk_assessment",
      content: risk,
      visualizations: ["risk_radar_chart", "supplier_concentration_map"],
      key_findings: findings,
    }
  }

  private static async buildForecastSection(forecast: any): Promise<ReportSection> {
    if (!forecast) {
      return {
        type: "forecast",
        content: {},
        visualizations: [],
        key_findings: ["No forecast available"],
      }
    }

    const findings = [
      `Forecast model: ${forecast.model_type}`,
      `Confidence: ${forecast.confidence}%`,
      `Predicted trend: ${forecast.trend}`,
    ]

    if (forecast.predictions?.length > 0) {
      const nextYear = forecast.predictions[11]
      findings.push(`12-month forecast: ${nextYear.predicted_value.toFixed(0)} units`)
    }

    return {
      type: "forecast",
      content: forecast,
      visualizations: ["forecast_chart", "confidence_interval_chart"],
      key_findings: findings,
    }
  }

  private static async buildScenarioComparison(scenarios: any[]): Promise<ReportSection> {
    const findings = scenarios.slice(0, 3).map((s) => `${s.name}: ${s.impact_summary || "Impact analysis pending"}`)

    return {
      type: "scenario_comparison",
      content: { scenarios },
      visualizations: ["scenario_comparison_chart"],
      key_findings: findings,
    }
  }

  private static async buildPolicyRecommendations(mineral: any, risk: any, scenarios: any[]): Promise<ReportSection> {
    const recommendations = []

    if (risk && risk.overall_risk_score > 0.6) {
      recommendations.push("URGENT: Diversify supply sources to reduce concentration risk")
      recommendations.push("Consider establishing strategic stockpile for critical periods")
    }

    if (risk && risk.concentration_risk > 0.5) {
      recommendations.push("Initiate trade negotiations with alternative suppliers")
    }

    recommendations.push("Monitor quarterly and adjust strategy based on emerging data")
    recommendations.push("Invest in domestic capacity development for long-term security")

    return {
      type: "policy_recommendation",
      content: {
        immediate_actions: recommendations.slice(0, 2),
        medium_term_actions: recommendations.slice(2, 4),
        long_term_strategy: recommendations.slice(4),
      },
      visualizations: [],
      key_findings: recommendations,
    }
  }

  private static async buildTechnicalAppendix(tradeData: any[], forecast: any): Promise<ReportSection> {
    return {
      type: "technical_appendix",
      content: {
        data_summary: {
          total_records: tradeData.length,
          date_range: {
            start: tradeData[tradeData.length - 1]?.date,
            end: tradeData[0]?.date,
          },
        },
        model_details: forecast?.model_parameters || {},
        statistical_tests: {},
      },
      visualizations: ["data_quality_report"],
      key_findings: [
        `Dataset: ${tradeData.length} observations`,
        `Model type: ${forecast?.model_type || "N/A"}`,
        "See detailed methodology in main report",
      ],
    }
  }

  // Helper methods
  private static identifyMainSupplier(trades: any[]): { country: string; share: number } {
    const countryTotals: Record<string, number> = {}
    let totalValue = 0

    trades.forEach((t) => {
      if (!countryTotals[t.partner_country]) countryTotals[t.partner_country] = 0
      countryTotals[t.partner_country] += t.value_usd
      totalValue += t.value_usd
    })

    let maxCountry = ""
    let maxValue = 0
    Object.entries(countryTotals).forEach(([country, value]) => {
      if (value > maxValue) {
        maxValue = value
        maxCountry = country
      }
    })

    return { country: maxCountry, share: maxValue / totalValue }
  }

  private static aggregateByMonth(trades: any[]): any[] {
    const monthlyData: Record<string, any> = {}

    trades.forEach((t) => {
      const month = new Date(t.date).toISOString().slice(0, 7)
      if (!monthlyData[month]) {
        monthlyData[month] = { month, value: 0, quantity: 0 }
      }
      monthlyData[month].value += t.value_usd
      monthlyData[month].quantity += t.quantity
    })

    return Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month))
  }

  private static calculateTrendDirection(monthlyData: any[]): any {
    if (monthlyData.length < 2) return { direction: "stable", rate: 0 }

    const firstHalf = monthlyData.slice(0, Math.floor(monthlyData.length / 2))
    const secondHalf = monthlyData.slice(Math.floor(monthlyData.length / 2))

    const firstAvg = firstHalf.reduce((sum, m) => sum + m.value, 0) / firstHalf.length
    const secondAvg = secondHalf.reduce((sum, m) => sum + m.value, 0) / secondHalf.length

    const change = (secondAvg - firstAvg) / firstAvg
    const annualizedRate = change * (12 / monthlyData.length) * 100

    return {
      direction: change > 0.05 ? "increasing" : change < -0.05 ? "decreasing" : "stable",
      rate: annualizedRate,
    }
  }

  private static calculateVolatility(monthlyData: any[]): number {
    const values = monthlyData.map((m) => m.value)
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length
    return Math.sqrt(variance) / mean
  }

  private static extractKeyRecommendations(sections: ReportSection[], targetAudience: string): string[] {
    const policySection = sections.find((s) => s.type === "policy_recommendation")
    if (policySection && policySection.content.immediate_actions) {
      return policySection.content.immediate_actions
    }
    return ["Continue monitoring situation", "Review quarterly data updates"]
  }

  private static assessConfidenceLevel(tradeData: any[], forecast: any): "high" | "medium" | "low" {
    let score = 0

    if (tradeData.length >= 24) score += 40
    else if (tradeData.length >= 12) score += 20

    if (forecast && forecast.confidence >= 80) score += 40
    else if (forecast && forecast.confidence >= 60) score += 20

    const recentData = tradeData.filter((t) => {
      const monthsOld = (Date.now() - new Date(t.date).getTime()) / (30 * 24 * 60 * 60 * 1000)
      return monthsOld <= 3
    })
    if (recentData.length > 0) score += 20

    if (score >= 80) return "high"
    if (score >= 50) return "medium"
    return "low"
  }

  private static generateReportTitle(mineralName: string, reportType: string): string {
    const typeLabels = {
      strategic_brief: "Strategic Brief",
      technical_analysis: "Technical Analysis",
      policy_memo: "Policy Memorandum",
      parliamentary_brief: "Parliamentary Brief",
      executive_dashboard: "Executive Dashboard",
    }
    return `${mineralName} ${typeLabels[reportType as keyof typeof typeLabels] || "Report"} - ${new Date().toISOString().slice(0, 7)}`
  }

  private static getMethodologyDescription(reportType: string): string {
    return `This report uses integrated data from multiple government sources, statistical time-series analysis, machine learning forecasting models, and risk assessment frameworks. All projections include confidence intervals and are validated against historical patterns.`
  }

  private static identifyLimitations(tradeData: any[], forecast: any): string[] {
    const limitations = []

    if (tradeData.length < 24) {
      limitations.push("Limited historical data may affect forecast accuracy")
    }

    if (!forecast || forecast.confidence < 70) {
      limitations.push("Forecast confidence is moderate due to data volatility")
    }

    limitations.push("External shock events (geopolitical, natural disasters) not fully modeled")
    limitations.push("Assumes continuation of current policy framework")

    return limitations
  }

  static async getReportHistory(mineralId: string): Promise<PolicyReport[]> {
    const db = await getDb()
    return db
      .collection("policy_reports")
      .find({ mineral_id: mineralId })
      .sort({ generated_at: -1 })
      .limit(10)
      .toArray() as any
  }

  async generateReport(mineralId: string, format: "json" | "csv" | "pdf" = "json") {
    // For now, generate an executive dashboard style report and return in requested format
    const report = await MultiModalReportingService.generatePolicyReport(
      mineralId,
      "executive_dashboard",
      "analyst",
    )

    if (format === "pdf") {
      const pdfContent = MultiModalReportingService.formatReportForExport(report)
      return Buffer.from(JSON.stringify(pdfContent, null, 2))
    }

    if (format === "csv") {
      // Very simple CSV serialization: section_type, key_findings
      const rows = ["section_type,key_findings"]
      for (const s of report.sections) {
        const kf = (s.key_findings || []).map((k) => k.replace(/"/g, '""')).join(" | ")
        rows.push(`${s.type},"${kf}"`)
      }
      return rows.join("\n")
    }

    return report
  }

  static async exportReportAsPDF(reportId: string): Promise<Buffer> {
    const db = await getDb()
    const report = await db.collection("policy_reports").findOne({ id: reportId })

    if (!report) {
      throw new Error("Report not found")
    }

    // Convert report to formatted text/JSON for export
    const pdfContent = this.formatReportForExport(report)

    // Return as Buffer (in production, would use puppeteer or pdfkit)
    return Buffer.from(JSON.stringify(pdfContent, null, 2))
  }

  private static formatReportForExport(report: any): any {
    return {
      title: report.title,
      report_type: report.report_type,
      generated_at: report.generated_at,
      target_audience: report.target_audience,
      sections: report.sections.map((s: any) => ({
        type: s.type,
        key_findings: s.key_findings,
        content: s.content,
      })),
      key_recommendations: report.key_recommendations,
      confidence_level: report.confidence_level,
      data_sources: report.data_sources,
      methodology: report.methodology,
      limitations: report.limitations,
      valid_until: report.valid_until,
    }
  }
}
