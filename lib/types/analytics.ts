export interface TrendAnalysis {
  _id?: string
  mineral_id: string
  period: "monthly" | "quarterly" | "yearly"
  start_date: Date
  end_date: Date
  trend_direction: "increasing" | "decreasing" | "stable"
  growth_rate: number
  seasonality_detected: boolean
  structural_breaks: Date[]
  created_at: Date
}

export interface CorrelationMatrix {
  _id?: string
  minerals: string[]
  correlation_values: number[][]
  date_range: {
    start: Date
    end: Date
  }
  created_at: Date
}

export interface PolicyAlert {
  _id?: string
  mineral_id: string
  alert_type: "supply_disruption" | "price_spike" | "dependency_increase" | "concentration_risk"
  severity: "low" | "medium" | "high" | "critical"
  message: string
  recommended_actions: string[]
  triggered_at: Date
  acknowledged: boolean
}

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
  >]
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
