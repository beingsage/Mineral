import { getDatabase } from "../mongodb"

// Feature 8: Assumption Registry (Epistemic Layer)
export interface RegisteredAssumption {
  assumption_id: string
  category: "data" | "model" | "economic" | "geopolitical" | "technical"
  description: string
  rationale: string
  confidence_level: "low" | "medium" | "high"
  source: string
  valid_from: Date
  valid_until: Date | null
  dependencies: string[] // Other assumption IDs
  evidence: Array<{
    type: "empirical" | "theoretical" | "expert_judgment"
    description: string
    source: string
  }>
  challenges: Array<{
    description: string
    severity: "low" | "medium" | "high"
    mitigation: string
  }>
  used_in: Array<{
    entity_type: "forecast" | "scenario" | "risk_assessment"
    entity_id: string
  }>
  version: number
  created_by: string
  created_at: Date
  updated_at: Date
}

export class AssumptionRegistryService {
  async registerAssumption(
    category: RegisteredAssumption["category"],
    description: string,
    rationale: string,
    confidence: RegisteredAssumption["confidence_level"],
    source: string,
    createdBy: string,
  ): Promise<RegisteredAssumption> {
    const db = await getDatabase()

    const assumption: RegisteredAssumption = {
      assumption_id: `ASM_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      category,
      description,
      rationale,
      confidence_level: confidence,
      source,
      valid_from: new Date(),
      valid_until: null,
      dependencies: [],
      evidence: [],
      challenges: [],
      used_in: [],
      version: 1,
      created_by: createdBy,
      created_at: new Date(),
      updated_at: new Date(),
    }

    await db.collection<RegisteredAssumption>("assumption_registry").insertOne(assumption)

    return assumption
  }

  async linkAssumptionToEntity(
    assumptionId: string,
    entityType: "forecast" | "scenario" | "risk_assessment",
    entityId: string,
  ): Promise<void> {
    const db = await getDatabase()

    await db.collection<RegisteredAssumption>("assumption_registry").updateOne(
      { assumption_id: assumptionId },
      {
        $push: {
          used_in: { entity_type: entityType, entity_id: entityId },
        },
        $set: { updated_at: new Date() },
      },
    )
  }

  async addEvidence(
    assumptionId: string,
    type: "empirical" | "theoretical" | "expert_judgment",
    description: string,
    source: string,
  ): Promise<void> {
    const db = await getDatabase()

    await db.collection<RegisteredAssumption>("assumption_registry").updateOne(
      { assumption_id: assumptionId },
      {
        $push: {
          evidence: { type, description, source },
        },
        $set: { updated_at: new Date() },
      },
    )
  }

  async addChallenge(
    assumptionId: string,
    description: string,
    severity: "low" | "medium" | "high",
    mitigation: string,
  ): Promise<void> {
    const db = await getDatabase()

    await db.collection<RegisteredAssumption>("assumption_registry").updateOne(
      { assumption_id: assumptionId },
      {
        $push: {
          challenges: { description, severity, mitigation },
        },
        $set: { updated_at: new Date() },
      },
    )
  }

  async invalidateAssumption(assumptionId: string, reason: string): Promise<void> {
    const db = await getDatabase()

    await db.collection<RegisteredAssumption>("assumption_registry").updateOne(
      { assumption_id: assumptionId },
      {
        $set: {
          valid_until: new Date(),
          updated_at: new Date(),
        },
        $push: {
          challenges: {
            description: `Assumption invalidated: ${reason}`,
            severity: "high" as const,
            mitigation: "Review all dependent analyses",
          },
        },
      },
    )
  }

  async getAssumptionChain(entityType: string, entityId: string): Promise<RegisteredAssumption[]> {
    const db = await getDatabase()

    const assumptions = await db
      .collection<RegisteredAssumption>("assumption_registry")
      .find({
        used_in: {
          $elemMatch: { entity_type: entityType, entity_id: entityId },
        },
      })
      .toArray()

    return assumptions
  }

  async auditAssumptions(): Promise<{
    total: number
    by_confidence: Record<string, number>
    by_category: Record<string, number>
    challenged: number
    expired: number
  }> {
    const db = await getDatabase()

    const all = await db.collection<RegisteredAssumption>("assumption_registry").find({}).toArray()

    const byConfidence: Record<string, number> = { low: 0, medium: 0, high: 0 }
    const byCategory: Record<string, number> = {}
    let challenged = 0
    let expired = 0

    for (const assumption of all) {
      byConfidence[assumption.confidence_level]++
      byCategory[assumption.category] = (byCategory[assumption.category] || 0) + 1

      if (assumption.challenges.length > 0) challenged++
      if (assumption.valid_until && assumption.valid_until < new Date()) expired++
    }

    return {
      total: all.length,
      by_confidence: byConfidence,
      by_category: byCategory,
      challenged,
      expired,
    }
  }
}
