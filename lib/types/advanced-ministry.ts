export interface GeopoliticalCascade {
  _id?: string
  trigger_event: {
    country: string
    event_type: "sanctions" | "conflict" | "policy_change" | "natural_disaster" | "supply_disruption"
    severity: number // 0-100
    affected_minerals: string[]
    timestamp: Date
  }
  cascade_nodes: CascadeNode[]
  total_impact_score: number
  affected_minerals_count: number
  supply_chain_depth: number
  estimated_economic_loss_usd: number
  policy_recommendations: string[]
  created_at: Date
  updated_at: Date
}

export interface CascadeNode {
  mineral_id: string
  level: number // 0 = direct, 1+ = indirect
  impact_type: "price" | "supply" | "demand" | "logistics"
  impact_magnitude: number // 0-100
  affected_industries: string[]
  buffer_capacity: number // months of supply
  vulnerability_score: number
  mitigation_options: string[]
}

export interface StrategicReserveOptimization {
  _id?: string
  mineral_id: string
  current_reserve_months: number
  optimal_reserve_months: number
  reserve_utilization_rate: number // 0-1
  rebalancing_recommendation: {
    target_quantity: number
    target_cost_usd: number
    priority: "critical" | "high" | "medium" | "low"
    timeline_months: number
  }
  scenario_analysis: ReserveScenario[]
  cost_benefit_analysis: {
    maintenance_cost_annual_usd: number
    opportunity_cost_usd: number
    value_at_risk_usd: number
    insurance_equivalent_value: number
  }
  created_at: Date
  updated_at: Date
}

export interface ReserveScenario {
  name: string
  geopolitical_risk_level: number
  supply_disruption_months: number
  required_reserve_months: number
  estimated_cost: number
  confidence_level: number
}

export interface SupplyChainNode {
  _id?: string
  node_id: string
  mineral_id: string
  node_type: "producer" | "processor" | "trader" | "consumer"
  location: {
    country: string
    city?: string
    coordinates?: {
      lat: number
      lon: number
    }
  }
  capacity: number
  capacity_unit: string
  current_utilization_rate: number // 0-1
  vulnerability_score: number
  alternatives_available: number
  geopolitical_risk: number // 0-100
  last_updated: Date
}

export interface SupplyChainResilience {
  _id?: string
  mineral_id: string
  overall_resilience_score: number // 0-100
  resilience_components: {
    supplier_diversity: number
    geographic_concentration: number
    processing_capacity: number
    transportation_redundancy: number
    emergency_buffer: number
  }
  critical_vulnerabilities: Vulnerability[]
  bottleneck_nodes: SupplyChainNode[]
  auto_generated_policy_recommendations: PolicyRecommendation[]
  scenario_stress_tests: StressTestResult[]
  created_at: Date
  updated_at: Date
}

export interface Vulnerability {
  severity: "critical" | "high" | "medium" | "low"
  location: string
  description: string
  impact_if_fails: string
  mitigation_options: string[]
  estimated_recovery_time_days: number
}

export interface PolicyRecommendation {
  recommendation: string
  rationale: string
  implementation_timeline: string
  estimated_cost_usd: number
  expected_resilience_improvement: number // percentage
  priority: number // 1-10
}

export interface StressTestResult {
  scenario_name: string
  disruption_type: string
  duration_months: number
  supply_loss_percentage: number
  price_spike_percentage: number
  demand_shortfall_percentage: number
  system_failure_probability: number
  mitigation_effectiveness: number
}
