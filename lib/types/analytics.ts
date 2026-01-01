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
