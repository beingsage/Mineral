export interface Mineral {
  _id?: string
  name: string
  symbol: string
  category: "rare_earth" | "base_metal" | "precious_metal" | "industrial" | "energy_transition"
  criticality_score: number
  applications: string[]
  value_chain_stage: string[]
  hs_codes: HSCodeMapping[]
  created_at: Date
  updated_at: Date
}

export interface HSCodeMapping {
  code: string
  chapter: string
  description: string
  form: "ore" | "concentrate" | "compound" | "refined" | "alloy"
  valid_from: Date
  valid_to?: Date
}

export interface TradeData {
  _id?: string
  mineral_id: string
  hs_code: string
  trade_type: "import" | "export"
  partner_country: string
  quantity: number
  quantity_unit: string
  value_usd: number
  date: Date
  port?: string
  source: "dgcis" | "tradestat" | "ibm" | "gsi"
  created_at: Date
}

export interface SupplyRisk {
  _id?: string
  mineral_id: string
  date: Date
  import_dependency_ratio: number
  supplier_concentration_hhi: number
  price_volatility_index: number
  supply_shock_sensitivity: number
  top_suppliers: Array<{
    country: string
    share_percentage: number
  }>
  risk_level: "low" | "medium" | "high" | "critical"
  created_at: Date
}

export interface Forecast {
  _id?: string
  mineral_id: string
  forecast_date: Date
  target_date: Date
  predicted_import_volume: number
  predicted_import_value: number
  confidence_lower: number
  confidence_upper: number
  model_type: "arima" | "lstm" | "hybrid"
  model_version: string
  created_at: Date
}

export interface Scenario {
  _id?: string
  name: string
  description: string
  created_by: string
  mineral_id: string
  base_forecast_id: string
  assumptions: ScenarioAssumption[]
  results: ScenarioResult
  created_at: Date
  updated_at: Date
}

export interface ScenarioAssumption {
  type: "supply_shock" | "demand_growth" | "policy_intervention" | "price_change"
  parameter: string
  value: number
  target_country?: string
}

export interface ScenarioResult {
  adjusted_import_volume: number
  adjusted_import_value: number
  risk_delta: number
  dependency_delta: number
  policy_recommendations: string[]
}
