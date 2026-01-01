import { getDatabase } from "../mongodb"
import type { SupplyRisk, TradeData } from "../types/mineral"

export class RiskEngine {
  async calculateImportDependency(mineralId: string, startDate: Date, endDate: Date): Promise<number> {
    const db = await getDatabase()

    const imports = await db
      .collection<TradeData>("trade_data")
      .aggregate([
        {
          $match: {
            mineral_id: mineralId,
            trade_type: "import",
            date: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: null,
            total_import_value: { $sum: "$value_usd" },
          },
        },
      ])
      .toArray()

    const exports = await db
      .collection<TradeData>("trade_data")
      .aggregate([
        {
          $match: {
            mineral_id: mineralId,
            trade_type: "export",
            date: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: null,
            total_export_value: { $sum: "$value_usd" },
          },
        },
      ])
      .toArray()

    const totalImport = imports[0]?.total_import_value || 0
    const totalExport = exports[0]?.total_export_value || 0
    const domesticConsumption = totalImport - totalExport

    if (domesticConsumption <= 0) return 0

    return (totalImport / domesticConsumption) * 100
  }

  async calculateSupplierConcentration(
    mineralId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<{ hhi: number; topSuppliers: Array<{ country: string; share: number }> }> {
    const db = await getDatabase()

    const supplierData = await db
      .collection<TradeData>("trade_data")
      .aggregate([
        {
          $match: {
            mineral_id: mineralId,
            trade_type: "import",
            date: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: "$partner_country",
            total_value: { $sum: "$value_usd" },
          },
        },
        {
          $sort: { total_value: -1 },
        },
      ])
      .toArray()

    const totalImportValue = supplierData.reduce((sum, s) => sum + s.total_value, 0)

    const supplierShares = supplierData.map((s) => ({
      country: s._id,
      share: (s.total_value / totalImportValue) * 100,
    }))

    const hhi = supplierShares.reduce((sum, s) => sum + Math.pow(s.share, 2), 0)

    return {
      hhi,
      topSuppliers: supplierShares.slice(0, 5),
    }
  }

  async calculatePriceVolatility(mineralId: string, startDate: Date, endDate: Date): Promise<number> {
    const db = await getDatabase()

    const monthlyPrices = await db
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
            _id: {
              year: { $year: "$date" },
              month: { $month: "$date" },
            },
            avg_unit_price: {
              $avg: { $divide: ["$value_usd", "$quantity"] },
            },
          },
        },
        {
          $sort: { "_id.year": 1, "_id.month": 1 },
        },
      ])
      .toArray()

    if (monthlyPrices.length < 2) return 0

    const prices = monthlyPrices.map((p) => p.avg_unit_price)
    const mean = prices.reduce((sum, p) => sum + p, 0) / prices.length
    const variance = prices.reduce((sum, p) => sum + Math.pow(p - mean, 2), 0) / prices.length
    const stdDev = Math.sqrt(variance)

    return (stdDev / mean) * 100
  }

  async generateSupplyRisk(mineralId: string, date: Date): Promise<SupplyRisk> {
    const endDate = date
    const startDate = new Date(date)
    startDate.setFullYear(startDate.getFullYear() - 1)

    const importDependency = await this.calculateImportDependency(mineralId, startDate, endDate)
    const concentration = await this.calculateSupplierConcentration(mineralId, startDate, endDate)
    const volatility = await this.calculatePriceVolatility(mineralId, startDate, endDate)

    const supplyShockSensitivity = (importDependency * 0.4 + concentration.hhi * 0.4 + volatility * 0.2) / 100

    let riskLevel: "low" | "medium" | "high" | "critical" = "low"
    if (supplyShockSensitivity > 0.7) riskLevel = "critical"
    else if (supplyShockSensitivity > 0.5) riskLevel = "high"
    else if (supplyShockSensitivity > 0.3) riskLevel = "medium"

    const db = await getDatabase()
    const risk: SupplyRisk = {
      mineral_id: mineralId,
      date,
      import_dependency_ratio: importDependency,
      supplier_concentration_hhi: concentration.hhi,
      price_volatility_index: volatility,
      supply_shock_sensitivity: supplyShockSensitivity,
      top_suppliers: concentration.topSuppliers.map((s) => ({
        country: s.country,
        share_percentage: s.share,
      })),
      risk_level: riskLevel,
      created_at: new Date(),
    }

    await db.collection<SupplyRisk>("supply_risks").insertOne(risk)

    return risk
  }

  async getLatestRisk(mineralId: string): Promise<SupplyRisk | null> {
    const db = await getDatabase()
    const risk = await db
      .collection<SupplyRisk>("supply_risks")
      .findOne({ mineral_id: mineralId }, { sort: { date: -1 } })
    return risk
  }
}
