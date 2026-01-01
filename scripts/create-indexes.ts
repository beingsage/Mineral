// Load environment variables from .env.local for standalone script runs
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { getDatabase } from "../lib/mongodb"

async function createIndexes() {
  const db = await getDatabase()

  console.log("Creating indexes...")

  // Trade data indexes
  await db.collection("trade_data").createIndex({ mineral_id: 1, date: 1 })
  await db.collection("trade_data").createIndex({ mineral_id: 1, trade_type: 1, date: 1 })
  await db.collection("trade_data").createIndex({ partner_country: 1, date: 1 })
  await db.collection("trade_data").createIndex({ hs_code: 1 })
  console.log("✓ Trade data indexes created")

  // Supply risk indexes
  await db.collection("supply_risks").createIndex({ mineral_id: 1, date: -1 })
  console.log("✓ Supply risk indexes created")

  // Forecast indexes
  await db.collection("forecasts").createIndex({ mineral_id: 1, forecast_date: -1 })
  await db.collection("forecasts").createIndex({ mineral_id: 1, target_date: 1 })
  console.log("✓ Forecast indexes created")

  // Scenario indexes
  await db.collection("scenarios").createIndex({ mineral_id: 1, created_at: -1 })
  console.log("✓ Scenario indexes created")

  // Mineral indexes
  await db.collection("minerals").createIndex({ name: 1 })
  await db.collection("minerals").createIndex({ category: 1 })
  await db.collection("minerals").createIndex({ "hs_codes.code": 1 })
  console.log("✓ Mineral indexes created")

  // Raw ingestion logs
  await db.collection("raw_ingestion_logs").createIndex({ batch_id: 1 })
  await db.collection("raw_ingestion_logs").createIndex({ source: 1, ingested_at: -1 })
  console.log("✓ Raw ingestion log indexes created")

  console.log("\nAll indexes created successfully!")
}

createIndexes()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Error creating indexes:", error)
    process.exit(1)
  })
