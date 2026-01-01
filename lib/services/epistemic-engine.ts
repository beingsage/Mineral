import { getDatabase } from "../mongodb"
import type { EpistemicMetadata, DataPoint, TrackedDecision } from "../types/epistemic"
import { AuditLogger } from "./audit-logger"

export class EpistemicEngine {
  private auditLogger = new AuditLogger()

  async trackDecision(decision: Omit<TrackedDecision, "_id">): Promise<string> {
    const db = await getDatabase()
    const result = await db.collection<TrackedDecision>("tracked_decisions").insertOne(decision)

    await this.auditLogger.log({
      action: "decision_tracked",
      entity_type: "decision",
      entity_id: decision.decision_id,
      changes: {},
      metadata: {
        decision_type: decision.decision_type,
        confidence: decision.confidence_metrics.overall_confidence,
      },
    })

    return result.insertedId.toString()
  }

  async getDecisionTrail(decisionId: string): Promise<TrackedDecision | null> {
    const db = await getDatabase()
    return await db.collection<TrackedDecision>("tracked_decisions").findOne({ decision_id: decisionId })
  }

  async queryInstitutionalMemory(
    decisionType: string,
    dateRange: { start: Date; end: Date },
  ): Promise<TrackedDecision[]> {
    const db = await getDatabase()
    return await db
      .collection<TrackedDecision>("tracked_decisions")
      .find({
        decision_type: decisionType,
        timestamp: { $gte: dateRange.start, $lte: dateRange.end },
      })
      .sort({ timestamp: -1 })
      .toArray()
  }

  createEpistemicMetadata(
    type: "measured" | "estimated" | "assumed" | "simulated" | "derived",
    source: string,
    method: string,
    confidence: number,
    assumptions: string[] = [],
    limitations: string[] = [],
  ): EpistemicMetadata {
    return {
      knowledge_type: type,
      confidence_level: confidence,
      provenance: {
        source,
        method,
        timestamp: new Date(),
        version: "1.0",
      },
      assumptions,
      limitations,
    }
  }

  wrapWithEpistemic<T>(value: T, metadata: EpistemicMetadata): DataPoint<T> {
    return { value, epistemic: metadata }
  }

  async assessDataQuality(
    collection: string,
    dateRange: { start: Date; end: Date },
  ): Promise<{
    completeness: number
    accuracy_proxy: number
    timeliness: number
    consistency: number
    overall_score: number
    issues: string[]
  }> {
    const db = await getDatabase()
    const coll = db.collection(collection)

    const totalExpected = this.calculateExpectedRecords(dateRange)
    const actualCount = await coll.countDocuments({
      date: { $gte: dateRange.start, $lte: dateRange.end },
    })

    const completeness = Math.min(actualCount / totalExpected, 1)

    const nullCounts = await coll.countDocuments({
      date: { $gte: dateRange.start, $lte: dateRange.end },
      $or: [{ quantity: { $exists: false } }, { quantity: 0 }, { value_usd: { $exists: false } }, { value_usd: 0 }],
    })

    const accuracy_proxy = 1 - nullCounts / Math.max(actualCount, 1)

    const latestRecord = await coll.findOne({}, { sort: { date: -1 } })
    const daysSinceUpdate = latestRecord
      ? (Date.now() - new Date(latestRecord.date).getTime()) / (1000 * 60 * 60 * 24)
      : 365
    const timeliness = Math.max(0, 1 - daysSinceUpdate / 90)

    const duplicates = await coll
      .aggregate([
        {
          $match: {
            date: { $gte: dateRange.start, $lte: dateRange.end },
          },
        },
        {
          $group: {
            _id: {
              date: "$date",
              partner_country: "$partner_country",
              hs_code: "$hs_code",
            },
            count: { $sum: 1 },
          },
        },
        {
          $match: { count: { $gt: 1 } },
        },
      ])
      .toArray()

    const consistency = 1 - Math.min(duplicates.length / Math.max(actualCount, 1), 1)

    const overall_score = completeness * 0.3 + accuracy_proxy * 0.3 + timeliness * 0.2 + consistency * 0.2

    const issues: string[] = []
    if (completeness < 0.8) issues.push("Incomplete data coverage")
    if (accuracy_proxy < 0.9) issues.push("High null/zero value count")
    if (timeliness < 0.5) issues.push("Data is outdated")
    if (consistency < 0.95) issues.push("Duplicate records detected")

    return {
      completeness,
      accuracy_proxy,
      timeliness,
      consistency,
      overall_score,
      issues,
    }
  }

  private calculateExpectedRecords(dateRange: { start: Date; end: Date }): number {
    const days = (dateRange.end.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24)
    return Math.ceil(days / 30) * 200
  }
}
