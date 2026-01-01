import { getDatabase } from "../mongodb"
import type { TradeData } from "../types/mineral"
import { MineralKnowledgeService } from "./mineral-knowledge"

export interface RawTradeRecord {
  hs_code: string
  trade_type: "import" | "export"
  partner_country: string
  quantity: number
  quantity_unit: string
  value_usd: number
  value_inr?: number
  date: string | Date
  port?: string
}

export interface ValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
}

export class IngestionService {
  private mineralService = new MineralKnowledgeService()

  async validateRecord(record: RawTradeRecord): Promise<ValidationResult> {
    const errors: string[] = []
    const warnings: string[] = []

    if (!record.hs_code || record.hs_code.length < 4) {
      errors.push("Invalid HS code format")
    }

    if (!["import", "export"].includes(record.trade_type)) {
      errors.push("Trade type must be 'import' or 'export'")
    }

    if (!record.partner_country || record.partner_country.length < 2) {
      errors.push("Partner country is required")
    }

    if (!record.quantity || record.quantity <= 0) {
      errors.push("Quantity must be greater than 0")
    }

    if (!record.value_usd || record.value_usd <= 0) {
      errors.push("Value must be greater than 0")
    }

    if (!record.date) {
      errors.push("Date is required")
    }

    const mineral = await this.mineralService.getMineralByHSCode(
      record.hs_code,
      typeof record.date === "string" ? new Date(record.date) : record.date,
    )

    if (!mineral) {
      warnings.push(`HS code ${record.hs_code} not mapped to any mineral`)
    }

    const unitPrice = record.value_usd / record.quantity
    if (unitPrice > 1000000 || unitPrice < 0.01) {
      warnings.push("Unit price seems unusual")
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    }
  }

  async ingestDGCISData(
    records: RawTradeRecord[],
    batchId: string,
  ): Promise<{
    inserted: number
    failed: number
    errors: Array<{ record: RawTradeRecord; reason: string }>
  }> {
    const db = await getDatabase()
    const tradeCollection = db.collection<TradeData>("trade_data")
    const rawCollection = db.collection("raw_ingestion_logs")

    await rawCollection.insertOne({
      batch_id: batchId,
      source: "dgcis",
      record_count: records.length,
      ingested_at: new Date(),
      records: records,
    })

    let inserted = 0
    let failed = 0
    const errors: Array<{ record: RawTradeRecord; reason: string }> = []

    for (const record of records) {
      try {
        const validation = await this.validateRecord(record)

        if (!validation.valid) {
          failed++
          errors.push({ record, reason: validation.errors.join("; ") })
          continue
        }

        const mineral = await this.mineralService.getMineralByHSCode(
          record.hs_code,
          typeof record.date === "string" ? new Date(record.date) : record.date,
        )

        if (!mineral) {
          failed++
          errors.push({ record, reason: "Mineral not found for HS code" })
          continue
        }

        const tradeData: Omit<TradeData, "_id"> = {
          mineral_id: mineral._id!.toString(),
          hs_code: record.hs_code,
          trade_type: record.trade_type,
          partner_country: record.partner_country,
          quantity: record.quantity,
          quantity_unit: record.quantity_unit,
          value_usd: record.value_usd,
          date: typeof record.date === "string" ? new Date(record.date) : record.date,
          port: record.port,
          source: "dgcis",
          created_at: new Date(),
        }

        await tradeCollection.insertOne(tradeData as TradeData)
        inserted++
      } catch (error) {
        failed++
        errors.push({ record, reason: error instanceof Error ? error.message : "Unknown error" })
      }
    }

    return { inserted, failed, errors }
  }

  async ingestIBMData(
    records: RawTradeRecord[],
    batchId: string,
  ): Promise<{
    inserted: number
    failed: number
    errors: Array<{ record: RawTradeRecord; reason: string }>
  }> {
    const db = await getDatabase()
    const rawCollection = db.collection("raw_ingestion_logs")

    await rawCollection.insertOne({
      batch_id: batchId,
      source: "ibm",
      record_count: records.length,
      ingested_at: new Date(),
      records: records,
    })

    return await this.ingestDGCISData(records, batchId)
  }

  async ingestTradeStat(
    records: RawTradeRecord[],
    batchId: string,
  ): Promise<{
    inserted: number
    failed: number
    errors: Array<{ record: RawTradeRecord; reason: string }>
  }> {
    const db = await getDatabase()
    const rawCollection = db.collection("raw_ingestion_logs")

    await rawCollection.insertOne({
      batch_id: batchId,
      source: "tradestat",
      record_count: records.length,
      ingested_at: new Date(),
      records: records,
    })

    return await this.ingestDGCISData(records, batchId)
  }

  async getIngestionStats(
    startDate?: Date,
    endDate?: Date,
  ): Promise<{
    total_batches: number
    total_records: number
    by_source: Record<string, number>
    recent_batches: Array<{
      batch_id: string
      source: string
      record_count: number
      ingested_at: Date
    }>
  }> {
    const db = await getDatabase()
    const rawCollection = db.collection("raw_ingestion_logs")

    const matchStage: any = {}
    if (startDate || endDate) {
      matchStage.ingested_at = {}
      if (startDate) matchStage.ingested_at.$gte = startDate
      if (endDate) matchStage.ingested_at.$lte = endDate
    }

    const stats = await rawCollection
      .aggregate([
        ...(Object.keys(matchStage).length > 0 ? [{ $match: matchStage }] : []),
        {
          $group: {
            _id: null,
            total_batches: { $sum: 1 },
            total_records: { $sum: "$record_count" },
          },
        },
      ])
      .toArray()

    const bySource = await rawCollection
      .aggregate([
        ...(Object.keys(matchStage).length > 0 ? [{ $match: matchStage }] : []),
        {
          $group: {
            _id: "$source",
            count: { $sum: "$record_count" },
          },
        },
      ])
      .toArray()

    const recentBatches = await rawCollection.find().sort({ ingested_at: -1 }).limit(10).toArray()

    return {
      total_batches: stats[0]?.total_batches || 0,
      total_records: stats[0]?.total_records || 0,
      by_source: bySource.reduce(
        (acc, item) => {
          acc[item._id] = item.count
          return acc
        },
        {} as Record<string, number>,
      ),
      recent_batches: recentBatches.map((b) => ({
        batch_id: b.batch_id,
        source: b.source,
        record_count: b.record_count,
        ingested_at: b.ingested_at,
      })),
    }
  }

  async deduplicateTradeData(mineralId: string, startDate: Date, endDate: Date): Promise<number> {
    const db = await getDatabase()
    const tradeCollection = db.collection<TradeData>("trade_data")

    const duplicates = await tradeCollection
      .aggregate([
        {
          $match: {
            mineral_id: mineralId,
            date: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: {
              mineral_id: "$mineral_id",
              hs_code: "$hs_code",
              trade_type: "$trade_type",
              partner_country: "$partner_country",
              date: "$date",
            },
            ids: { $push: "$_id" },
            count: { $sum: 1 },
          },
        },
        {
          $match: {
            count: { $gt: 1 },
          },
        },
      ])
      .toArray()

    let removed = 0
    for (const dup of duplicates) {
      const idsToRemove = dup.ids.slice(1)
      await tradeCollection.deleteMany({ _id: { $in: idsToRemove } })
      removed += idsToRemove.length
    }

    return removed
  }
}
