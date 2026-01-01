import { getDatabase } from "../mongodb"

export interface AuditLog {
  _id?: string
  timestamp: Date
  user_id?: string
  user_role?: string
  action: string
  entity_type: string
  entity_id?: string
  changes: Record<string, any>
  metadata?: Record<string, any>
  ip_address?: string
  user_agent?: string
  status?: "success" | "failure"
  error_message?: string
}

export class AuditLogger {
  async log(entry: Omit<AuditLog, "_id" | "timestamp">): Promise<void> {
    const db = await getDatabase()

    const auditEntry: AuditLog = {
      ...entry,
      timestamp: new Date(),
      status: entry.status || "success",
    }

    await db.collection<AuditLog>("audit_logs").insertOne(auditEntry)
  }

  async logDataIngestion(
    source: string,
    recordCount: number,
    status: "success" | "failure",
    details: Record<string, any>,
  ): Promise<void> {
    await this.log({
      action: "data_ingestion",
      entity_type: "trade_data",
      changes: {
        source,
        record_count: recordCount,
        ...details,
      },
      status,
    })
  }

  async logModelTraining(
    mineralId: string,
    modelType: string,
    status: "success" | "failure",
    metrics?: Record<string, any>,
  ): Promise<void> {
    await this.log({
      action: "model_training",
      entity_type: "forecast_model",
      entity_id: mineralId,
      changes: {},
      metadata: {
        model_type: modelType,
        metrics: metrics || {},
      },
      status,
    })
  }

  async logScenarioCreation(
    scenarioId: string,
    userId: string,
    scenarioType: string,
    parameters: Record<string, any>,
  ): Promise<void> {
    await this.log({
      action: "scenario_creation",
      entity_type: "scenario",
      entity_id: scenarioId,
      user_id: userId,
      changes: {},
      metadata: {
        scenario_type: scenarioType,
        parameters,
      },
      status: "success",
    })
  }

  async logDataAccess(userId: string, entityType: string, entityId: string, action: string): Promise<void> {
    await this.log({
      action: `data_access_${action}`,
      entity_type: entityType,
      entity_id: entityId,
      user_id: userId,
      changes: {},
      status: "success",
    })
  }

  async getAuditLogs(
    filters: {
      startDate?: Date
      endDate?: Date
      userId?: string
      action?: string
      entityType?: string
    },
    limit = 100,
  ): Promise<AuditLog[]> {
    const db = await getDatabase()

    const query: any = {}

    if (filters.startDate || filters.endDate) {
      query.timestamp = {}
      if (filters.startDate) query.timestamp.$gte = filters.startDate
      if (filters.endDate) query.timestamp.$lte = filters.endDate
    }

    if (filters.userId) query.user_id = filters.userId
    if (filters.action) query.action = filters.action
    if (filters.entityType) query.entity_type = filters.entityType

    const logs = await db.collection<AuditLog>("audit_logs").find(query).sort({ timestamp: -1 }).limit(limit).toArray()

    return logs
  }
}

export { AuditLogger as AuditLoggerService }
