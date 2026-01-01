import { getDatabase } from "../mongodb"
import type { TradeData } from "../types/mineral"

export interface ProcessedDataset {
  _id?: string
  mineral_id: string
  aggregation_level: "daily" | "monthly" | "quarterly" | "yearly"
  start_date: Date
  end_date: Date
  total_import_volume: number
  total_import_value: number
  total_export_volume: number
  total_export_value: number
  net_trade_balance: number
  average_unit_price: number
  country_breakdown: Array<{
    country: string
    import_value: number
    export_value: number
  }>
  processed_at: Date
}

export class DataProcessingService {
  async aggregateTradeData(
    mineralId: string,
    startDate: Date,
    endDate: Date,
    level: "monthly" | "quarterly" | "yearly",
  ): Promise<ProcessedDataset[]> {
    const db = await getDatabase()

    let groupBy: any
    switch (level) {
      case "monthly":
        groupBy = {
          year: { $year: "$date" },
          month: { $month: "$date" },
        }
        break
      case "quarterly":
        groupBy = {
          year: { $year: "$date" },
          quarter: { $ceil: { $divide: [{ $month: "$date" }, 3] } },
        }
        break
      case "yearly":
        groupBy = {
          year: { $year: "$date" },
        }
        break
    }

    const aggregated = await db
      .collection<TradeData>("trade_data")
      .aggregate([
        {
          $match: {
            mineral_id: mineralId,
            date: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: groupBy,
            import_volume: {
              $sum: {
                $cond: [{ $eq: ["$trade_type", "import"] }, "$quantity", 0],
              },
            },
            import_value: {
              $sum: {
                $cond: [{ $eq: ["$trade_type", "import"] }, "$value_usd", 0],
              },
            },
            export_volume: {
              $sum: {
                $cond: [{ $eq: ["$trade_type", "export"] }, "$quantity", 0],
              },
            },
            export_value: {
              $sum: {
                $cond: [{ $eq: ["$trade_type", "export"] }, "$value_usd", 0],
              },
            },
            total_quantity: { $sum: "$quantity" },
            total_value: { $sum: "$value_usd" },
          },
        },
        {
          $sort: { "_id.year": 1, "_id.month": 1, "_id.quarter": 1 },
        },
      ])
      .toArray()

    const results: ProcessedDataset[] = []

    for (const agg of aggregated) {
      const periodStart = this.getPeriodStart(agg._id, level)
      const periodEnd = this.getPeriodEnd(agg._id, level)

      const countryBreakdown = await this.getCountryBreakdown(mineralId, periodStart, periodEnd)

      const avgUnitPrice = agg.total_quantity > 0 ? agg.total_value / agg.total_quantity : 0

      results.push({
        mineral_id: mineralId,
        aggregation_level: level,
        start_date: periodStart,
        end_date: periodEnd,
        total_import_volume: agg.import_volume,
        total_import_value: agg.import_value,
        total_export_volume: agg.export_volume,
        total_export_value: agg.export_value,
        net_trade_balance: agg.import_value - agg.export_value,
        average_unit_price: avgUnitPrice,
        country_breakdown: countryBreakdown,
        processed_at: new Date(),
      })
    }

    await db.collection<ProcessedDataset>("processed_datasets").insertMany(results)

    return results
  }

  private getPeriodStart(id: any, level: "monthly" | "quarterly" | "yearly"): Date {
    if (level === "yearly") {
      return new Date(id.year, 0, 1)
    } else if (level === "quarterly") {
      const month = (id.quarter - 1) * 3
      return new Date(id.year, month, 1)
    } else {
      return new Date(id.year, id.month - 1, 1)
    }
  }

  private getPeriodEnd(id: any, level: "monthly" | "quarterly" | "yearly"): Date {
    if (level === "yearly") {
      return new Date(id.year, 11, 31)
    } else if (level === "quarterly") {
      const month = id.quarter * 3 - 1
      return new Date(id.year, month + 1, 0)
    } else {
      return new Date(id.year, id.month, 0)
    }
  }

  private async getCountryBreakdown(
    mineralId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<Array<{ country: string; import_value: number; export_value: number }>> {
    const db = await getDatabase()

    const breakdown = await db
      .collection<TradeData>("trade_data")
      .aggregate([
        {
          $match: {
            mineral_id: mineralId,
            date: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: "$partner_country",
            import_value: {
              $sum: {
                $cond: [{ $eq: ["$trade_type", "import"] }, "$value_usd", 0],
              },
            },
            export_value: {
              $sum: {
                $cond: [{ $eq: ["$trade_type", "export"] }, "$value_usd", 0],
              },
            },
          },
        },
        {
          $sort: { import_value: -1 },
        },
        {
          $limit: 10,
        },
      ])
      .toArray()

    return breakdown.map((b) => ({
      country: b._id,
      import_value: b.import_value,
      export_value: b.export_value,
    }))
  }

  async normalizeUnits(mineralId: string, targetUnit: string): Promise<number> {
    const db = await getDatabase()
    const tradeCollection = db.collection<TradeData>("trade_data")

    const conversionRates: Record<string, Record<string, number>> = {
      MT: { KG: 1000, TON: 1, LBS: 2204.62 },
      KG: { MT: 0.001, TON: 0.001, LBS: 2.20462 },
      TON: { MT: 1, KG: 1000, LBS: 2204.62 },
      LBS: { MT: 0.000453592, KG: 0.453592, TON: 0.000453592 },
    }

    const records = await tradeCollection.find({ mineral_id: mineralId }).toArray()

    let updated = 0

    for (const record of records) {
      if (record.quantity_unit !== targetUnit && conversionRates[record.quantity_unit]?.[targetUnit]) {
        const conversionFactor = conversionRates[record.quantity_unit][targetUnit]
        const newQuantity = record.quantity * conversionFactor

        await tradeCollection.updateOne(
          { _id: record._id },
          {
            $set: {
              quantity: newQuantity,
              quantity_unit: targetUnit,
            },
          },
        )
        updated++
      }
    }

    return updated
  }

  async fillMissingValues(mineralId: string, method: "interpolate" | "forward_fill" | "mean"): Promise<number> {
    const db = await getDatabase()

    const timeSeries = await db
      .collection<TradeData>("trade_data")
      .find({ mineral_id: mineralId })
      .sort({ date: 1 })
      .toArray()

    let filled = 0

    for (let i = 1; i < timeSeries.length - 1; i++) {
      if (timeSeries[i].quantity === 0 || timeSeries[i].value_usd === 0) {
        switch (method) {
          case "interpolate":
            timeSeries[i].quantity = (timeSeries[i - 1].quantity + timeSeries[i + 1].quantity) / 2
            timeSeries[i].value_usd = (timeSeries[i - 1].value_usd + timeSeries[i + 1].value_usd) / 2
            break
          case "forward_fill":
            timeSeries[i].quantity = timeSeries[i - 1].quantity
            timeSeries[i].value_usd = timeSeries[i - 1].value_usd
            break
          case "mean":
            const mean =
              timeSeries.reduce((sum, t) => sum + t.quantity, 0) / timeSeries.filter((t) => t.quantity > 0).length
            timeSeries[i].quantity = mean
            break
        }

        await db.collection<TradeData>("trade_data").updateOne(
          { _id: timeSeries[i]._id },
          {
            $set: {
              quantity: timeSeries[i].quantity,
              value_usd: timeSeries[i].value_usd,
            },
          },
        )
        filled++
      }
    }

    return filled
  }
}
