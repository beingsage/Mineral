import { getDatabase } from "./mongodb"

export class DatabaseBootstrap {
  static async initialize(): Promise<void> {
    try {
      const db = await getDatabase()

      // Create indexes for optimal performance
      await this.createIndexes(db)

      // Create constraints and validations
      await this.createConstraints(db)

      console.log("[v0] Database bootstrap completed successfully")
    } catch (error) {
      console.error("[v0] Database bootstrap failed:", error)
      throw error
    }
  }

  private static async createIndexes(db: any): Promise<void> {
    // Trade data indexes
    await db.collection("trade_data").createIndex({ mineral_id: 1, date: -1 })
    await db.collection("trade_data").createIndex({ date: 1 })
    await db.collection("trade_data").createIndex({ partner_country: 1 })

    // Mineral indexes
    await db.collection("minerals").createIndex({ hs_codes: 1 })
    await db.collection("minerals").createIndex({ name: 1 })

    // Supply risk indexes
    await db.collection("supply_risks").createIndex({ mineral_id: 1, assessed_at: -1 })

    // Forecast indexes
    await db.collection("forecasts").createIndex({ mineral_id: 1, forecast_date: -1 })

    // Scenario indexes
    await db.collection("scenarios").createIndex({ mineral_id: 1, created_at: -1 })

    // State extraction analysis indexes
    await db.collection("state_extraction_analysis").createIndex({ created_at: -1 })
    await db.collection("state_extraction_analysis").createIndex({ "analysis_period.start_year": 1, "analysis_period.end_year": 1 })

    // GST mineral data indexes
    await db.collection("gst_mineral_data").createIndex({ state_code: 1, chapter: 1, tax_period: -1 })
    await db.collection("gst_mineral_data").createIndex({ hsn_code: 1 })
    await db.collection("gst_mineral_data").createIndex({ created_at: -1 })

    // IBM production data indexes
    await db.collection("ibm_production_data").createIndex({ mineral_id: 1, state: 1, year: -1 })
    await db.collection("ibm_production_data").createIndex({ state: 1, district: 1 })
    await db.collection("ibm_production_data").createIndex({ year: 1 })

    // GSI geological data indexes
    await db.collection("gsi_geological_data").createIndex({ mineral_id: 1, state: 1 })
    await db.collection("gsi_geological_data").createIndex({ state: 1, resource_category: 1 })
    await db.collection("gsi_geological_data").createIndex({ district: 1, block_name: 1 })

    // Anomaly report indexes
    await db.collection("anomaly_reports").createIndex({ mineral_id: 1, created_at: -1 })

    // Volatility forecast indexes
    await db.collection("volatility_forecasts").createIndex({ mineral_id: 1, forecast_date: -1 })

    // Policy reports indexes
    await db.collection("policy_reports").createIndex({ mineral_id: 1, generated_at: -1 })

    // Audit logs indexes
    await db.collection("audit_logs").createIndex({ entity_type: 1, entity_id: 1, timestamp: -1 })
    await db.collection("audit_logs").createIndex({ timestamp: -1 })

    console.log("[v0] Database indexes created successfully")
  }

  private static async createConstraints(db: any): Promise<void> {
    // Create unique indexes for key collections
    try {
      await db.collection("minerals").createIndex({ name: 1 }, { unique: true })
    } catch (error) {
      // Index might already exist
    }

    console.log("[v0] Database constraints created successfully")
  }

  static async isInitialized(): Promise<boolean> {
    try {
      const db = await getDatabase()
      const collections = await db.listCollections().toArray()
      const requiredCollections = [
        "minerals",
        "trade_data",
        "supply_risks",
        "forecasts",
        "scenarios",
        "state_extraction_analysis",
        "gst_mineral_data",
        "ibm_production_data",
        "gsi_geological_data",
      ]

      const existingNames = collections.map((c: any) => c.name)
      return requiredCollections.every((col) => existingNames.includes(col))
    } catch (error) {
      return false
    }
  }
}
