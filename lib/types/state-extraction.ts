/**
 * State-Level Mineral Extraction Mapping Types
 * 
 * This module provides TypeScript interfaces for analyzing state-wise mineral
 * extraction patterns in India using GST data, IBM (Indian Bureau of Mines),
 * and GSI (Geological Survey of India) data sources.
 * 
 * Key Concepts:
 * - GST HSN codes (Chapter 25-27) for mineral identification
 * - State-wise production data from IBM/GSI
 * - Value chain mapping (extraction → processing → consumption)
 * - Cross-reference analysis between tax and production data
 */

// ============================================================================
// Core Data Structures
// ============================================================================

export interface MineralProducingState {
  _id?: string
  state_code: string
  state_name: string
  region: "north" | "south" | "east" | "west" | "central" | "northeast"
  mineral_production: StateMineralProduction[]
  processing_capacity: StateProcessingCapacity[]
  infrastructure_score: number // 0-100
  environmental_clearance_status: Record<string, "pending" | "approved" | "rejected">
  created_at: Date
  updated_at: Date
}

export interface StateMineralProduction {
  mineral_id: string
  mineral_name: string
  hs_code: string
  production_volume_metric_tons: number
  production_value_crore_inr: number
  year: number
  primary_districts: string[]
  reserve_estimate_metric_tons: number
  grade_quality: string
  mining_method: "open_cast" | "underground" | "both"
}

export interface StateProcessingCapacity {
  mineral_id: string
  mineral_name: string
  processing_type: "refining" | "concentrating" | "beneficiation" | "fabrication"
  capacity_metric_tons_per_year: number
  utilization_rate: number // 0-1
  number_of_plants: number
  primary_technology: string
}

// ============================================================================
// GST Data Integration
// ============================================================================

export interface GSTMineralData {
  _id?: string
  hsn_code: string
  chapter: string // 25, 26, or 27
  description: string
  state_code: string
  state_name: string
  tax_period: string // "2023-24", "Q1 2024", etc.
  total_collection_crore_inr: number
  total_cess_crore_inr: number
  taxpayer_count: number
  return_filed_count: number
  taxable_value_crore_inr: number
  integrated_tax_collected: number
  central_tax_collected: number
  state_tax_collected: number
  cess_collected: number
  import_value_crore_inr: number
  domestic_value_crore_inr: number
  export_value_crore_inr: number
  created_at: Date
}

export interface GSTHSNMapping {
  hsn_code: string
  chapter: string
  mineral_ids: string[]
  mineral_names: string[]
  common_forms: string[]
  valid_from: Date
  valid_to?: Date
  source: "gst_network" | "customs" | "dgcis"
}

// ============================================================================
// IBM/GSI Data Integration
// ============================================================================

export interface IBMProductionData {
  _id?: string
  mineral_id: string
  mineral_name: string
  state: string
  district: string
  mine_name: string
  mine_owner: string
  production_quantity: number
  unit: string
  sale_value_crore_inr: number
  royalties_paid_crore_inr: number
  employment_count: number
  area_hectares: number
  production_type: "regular" | "captive" | "associated"
  working_status: "working" | "non_working" | "temporary_discontinued" | "permanent_discontinued"
  year: number
  quarter?: string
  created_at: Date
}

export interface GSIGeologicalData {
  _id?: string
  mineral_id: string
  state: string
  district: string
  block_name: string
  resource_category: "measured" | "indicated" | "inferred" | "speculative"
  resource_quantity_metric_tons: number
  average_grade_percent: string
  exploration_status: "reconnaissance" | "prospecting" | "general_exploration" | "detailed_exploration"
  geological_report_date: Date
  estimated_recoverable_percent: number
  associated_minerals: string[]
  infrastructure_availability: string[]
  created_at: Date
}

// ============================================================================
// Cross-Reference Analysis Results
// ============================================================================

export interface StateExtractionAnalysis {
  _id?: string
  analysis_period: {
    start_year: number
    end_year: number
  }
  states_analyzed: StateExtractionSummary[]
  value_chain_flows: ValueChainFlow[]
  gst_production_correlation: GSTProductionCorrelation[]
  gaps_identified: ExtractionGap[]
  recommendations: ExtractionRecommendation[]
  metadata: {
    data_sources: string[]
    analysis_version: string
    last_updated: Date
  }
  created_at: Date
}

export interface StateExtractionSummary {
  state_code: string
  state_name: string
  region: string
  total_production_value_crore_inr: number
  total_production_volume_metric_tons: number
  mineral_breakdown: Array<{
    mineral_id: string
    mineral_name: string
    production_volume: number
    production_value: number
    gst_contribution: number
    processing_share: number
    market_share_percent: number
    year_over_year_growth: number
    trend_direction: "increasing" | "decreasing" | "stable"
  }>
  gst_efficiency_index: number
  value_chain_position: "extraction" | "processing" | "mixed" | "consumption"
  key_challenges: string[]
  development_opportunities: string[]
}

export interface ValueChainFlow {
  source_state: string
  source_state_code: string
  destination_state: string
  destination_state_code: string
  mineral_id: string
  mineral_name: string
  flow_type: "raw_material" | "processed" | "waste" | "byproduct"
  volume_metric_tons_per_year: number
  estimated_value_crore_inr: number
  transport_mode: "rail" | "road" | "sea" | "pipeline" | "multiple"
  primary_route: string
}

export interface GSTProductionCorrelation {
  mineral_id: string
  mineral_name: string
  hsn_codes: string[]
  state_code: string
  state_name: string
  gst_collection_crore_inr: number
  production_volume_metric_tons: number
  production_value_crore_inr: number
  tax_per_unit_kg: number
  correlation_strength: "strong" | "moderate" | "weak" | "no_data"
  data_quality_score: number
  analysis_notes: string
}

export interface ExtractionGap {
  gap_type: "production_gap" | "processing_gap" | "data_gap" | "policy_gap"
  mineral_id: string
  mineral_name: string
  affected_states: string[]
  gap_severity: "critical" | "high" | "medium" | "low"
  estimated_value_crore_inr: number
  potential_impact: string
  suggested_action: string
  priority_rank: number
}

export interface ExtractionRecommendation {
  recommendation_type: "capacity_expansion" | "infrastructure_investment" | "policy_intervention" | "data_improvement"
  target_states: string[]
  target_minerals: string[]
  expected_benefit: string
  estimated_investment_crore_inr: number
  implementation_timeline_months: number
  risk_factors: string[]
  success_metrics: string[]
  priority: "immediate" | "short_term" | "medium_term" | "long_term"
}

// ============================================================================
// Query and Filter Types
// ============================================================================

export interface StateExtractionQuery {
  states?: string[]
  minerals?: string[]
  startYear?: number
  endYear?: number
  chapters?: string[]
  includeProcessing?: boolean
  includeValueChainFlows?: boolean
  correlationThreshold?: number
  dataSource?: ("gst" | "ibm" | "gsi")[]
}

// ============================================================================
// API Response Types
// ============================================================================

export interface StateExtractionAPIResponse {
  success: boolean
  analysis?: StateExtractionAnalysis
  summary?: {
    total_states: number
    total_production_value: number
    top_producing_states: Array<{ state: string; value: number }>
    top_minerals: Array<{ mineral: string; production: number }>
    gst_correlation_score: number
  }
  error?: string
  metadata: {
    generated_at: Date
    data_sources: string[]
    processing_time_ms: number
  }
}

// ============================================================================
// Constants
// ============================================================================

export const MINERAL_HSN_CHAPTERS = {
  "25": {
    name: "Salt; Sulfur; Earths and Stone; Plastering Materials, Lime and Cement",
    minerals: ["salt", "sulfur", "limestone", "dolomite", "gypsum", "clay", "silica"]
  },
  "26": {
    name: "Ores, Slag and Ash",
    minerals: ["iron_ore", "copper_ore", "lead_ore", "zinc_ore", "bauxite", "manganese_ore", "chromite", "gold_ore"]
  },
  "27": {
    name: "Mineral Fuels, Mineral Oils and Products of their Distillation",
    minerals: ["coal", "lignite", "petroleum_crude", "natural_gas"]
  }
} as const

export const INDIAN_MINERAL_PRODUCING_STATES = [
  { code: "AN", name: "Andaman and Nicobar Islands", region: "east" },
  { code: "AP", name: "Andhra Pradesh", region: "south" },
  { code: "AR", name: "Arunachal Pradesh", region: "northeast" },
  { code: "AS", name: "Assam", region: "northeast" },
  { code: "BR", name: "Bihar", region: "east" },
  { code: "CG", name: "Chhattisgarh", region: "central" },
  { code: "GA", name: "Goa", region: "west" },
  { code: "GJ", name: "Gujarat", region: "west" },
  { code: "HP", name: "Himachal Pradesh", region: "north" },
  { code: "HR", name: "Haryana", region: "north" },
  { code: "JH", name: "Jharkhand", region: "east" },
  { code: "JK", name: "Jammu and Kashmir", region: "north" },
  { code: "KA", name: "Karnataka", region: "south" },
  { code: "KL", name: "Kerala", region: "south" },
  { code: "MH", name: "Maharashtra", region: "west" },
  { code: "ML", name: "Meghalaya", region: "northeast" },
  { code: "MN", name: "Manipur", region: "northeast" },
  { code: "MP", name: "Madhya Pradesh", region: "central" },
  { code: "MZ", name: "Mizoram", region: "northeast" },
  { code: "NL", name: "Nagaland", region: "northeast" },
  { code: "OR", name: "Odisha", region: "east" },
  { code: "PB", name: "Punjab", region: "north" },
  { code: "PY", name: "Puducherry", region: "south" },
  { code: "RJ", name: "Rajasthan", region: "north" },
  { code: "SK", name: "Sikkim", region: "northeast" },
  { code: "TN", name: "Tamil Nadu", region: "south" },
  { code: "TR", name: "Tripura", region: "northeast" },
  { code: "TS", name: "Telangana", region: "south" },
  { code: "UK", name: "Uttarakhand", region: "north" },
  { code: "UP", name: "Uttar Pradesh", region: "central" },
  { code: "WB", name: "West Bengal", region: "east" }
] as const

export type IndianStateCode = typeof INDIAN_MINERAL_PRODUCING_STATES[number]["code"]
export type IndianStateName = typeof INDIAN_MINERAL_PRODUCING_STATES[number]["name"]

