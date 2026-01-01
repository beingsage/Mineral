export type KnowledgeSource = "measured" | "estimated" | "assumed" | "simulated" | "derived"

export interface EpistemicMetadata {
  knowledge_type: KnowledgeSource
  confidence_level: number // 0-1
  provenance: {
    source: string
    method: string
    timestamp: Date
    version: string
  }
  assumptions: string[]
  limitations: string[]
  validity_window?: {
    start: Date
    end: Date
  }
}

export interface DataPoint<T> {
  value: T
  epistemic: EpistemicMetadata
}

export interface TrackedDecision {
  _id?: string
  decision_id: string
  decision_type: "forecast" | "scenario" | "risk_assessment" | "policy_simulation"
  timestamp: Date
  user_id?: string

  // Decision traceability - answers "how do we know this?"
  data_sources: Array<{
    collection: string
    query: any
    record_count: number
    date_range: { start: Date; end: Date }
  }>

  assumptions: Array<{
    assumption: string
    justification: string
    confidence: number
  }>

  models_used: Array<{
    model_name: string
    model_version: string
    parameters: Record<string, any>
    training_date?: Date
  }>

  time_scope: {
    analysis_period: { start: Date; end: Date }
    projection_period?: { start: Date; end: Date }
  }

  result: any
  confidence_metrics: {
    overall_confidence: number
    uncertainty_sources: string[]
  }
}
