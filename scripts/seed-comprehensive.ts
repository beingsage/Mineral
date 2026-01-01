// Use a relative import so the script can be run with `tsx`/`ts-node`
// without requiring tsconfig path mapping to be registered.
// Load env vars from .env.local when running scripts directly (tsx/ts-node)
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { getDatabase } from "../lib/mongodb"

async function seedComprehensiveData() {
  const db = await getDatabase()

  console.log("[v0] Starting comprehensive data seeding...")

  // 1. Clear existing data
  console.log("[v0] Clearing existing collections...")
  const collectionsToClean = [
    "trade_data",
    "supply_risks",
    "forecasts",
    "scenarios",
    "anomaly_reports",
    "volatility_forecasts",
    "policy_reports",
  ]

  for (const collection of collectionsToClean) {
    try {
      await db.collection(collection).deleteMany({})
    } catch (error) {
      // Collection might not exist yet
    }
  }

  // 2. Get or create minerals
  const minerals = await db.collection("minerals").find({}).toArray()
  if (minerals.length === 0) {
    console.log("[v0] No minerals found, creating core minerals...")
    const coreMinerals = [
      { name: "Lithium", hs_code: "280540", criticality_score: 0.95 },
      { name: "Cobalt", hs_code: "810510", criticality_score: 0.92 },
      { name: "Nickel", hs_code: "750110", criticality_score: 0.85 },
      { name: "Rare Earth Elements", hs_code: "280530", criticality_score: 0.98 },
      { name: "Copper", hs_code: "740110", criticality_score: 0.78 },
    ]

    for (const mineral of coreMinerals) {
      await db.collection("minerals").insertOne({
        ...mineral,
        created_at: new Date(),
      })
    }
  }

  // 3. Seed trade data (3 years of monthly data)
  console.log("[v0] Seeding 36 months of trade data per mineral...")
  const allMinerals = await db.collection("minerals").find({}).toArray()

  for (const mineral of allMinerals) {
    const trades = []
    const baseDate = new Date()
    baseDate.setFullYear(baseDate.getFullYear() - 3)

    for (let i = 0; i < 36; i++) {
      const currentDate = new Date(baseDate)
      currentDate.setMonth(currentDate.getMonth() + i)

      // Create 2-3 trades per month from different suppliers
      const suppliers = ["China", "Vietnam", "Indonesia", "DRC", "Australia", "Chile", "Peru"]

      for (let j = 0; j < Math.floor(Math.random() * 2) + 2; j++) {
        const supplier = suppliers[Math.floor(Math.random() * suppliers.length)]
        const baseVolume = Math.random() * 5000 + 1000
        const volumeVariation = (Math.random() - 0.5) * 2000
        const quantity = Math.max(100, baseVolume + volumeVariation)
        const unitPrice = Math.random() * 500 + 100
        const valueUSD = quantity * unitPrice

        trades.push({
          mineral_id: mineral._id.toString(),
          date: currentDate,
          partner_country: supplier,
          import_type: "direct",
          quantity,
          unit: "MT",
          unit_price: unitPrice,
          value_usd: valueUSD,
          trade_type: "import",
          source: "DGCI&S",
          created_at: new Date(),
        })
      }
    }

    await db.collection("trade_data").insertMany(trades)
    console.log(`[v0] Seeded ${trades.length} trade records for ${mineral.name}`)
  }

  // 4. Seed supply risks
  console.log("[v0] Seeding supply risk assessments...")
  for (const mineral of allMinerals) {
    const riskAssessment = {
      mineral_id: mineral._id.toString(),
      import_dependency_ratio: Math.random() * 0.8 + 0.2,
      concentration_risk: Math.random() * 0.7 + 0.3,
      geopolitical_risk: Math.random() * 0.6 + 0.2,
      price_volatility: Math.random() * 0.5 + 0.1,
      overall_risk_score: Math.random() * 0.7 + 0.3,
      assessed_at: new Date(),
      created_at: new Date(),
    }

    await db.collection("supply_risks").insertOne(riskAssessment)
  }

  // 5. Seed scenarios
  console.log("[v0] Seeding policy scenarios...")
  for (const mineral of allMinerals) {
    const scenarios = [
      {
        name: "Diversified Supply",
        description: "Successfully diversify supply sources",
        parameters: { supplier_concentration_reduction: 0.3, cost_increase: 0.05 },
        impact_summary: "Risk reduced by 30%, cost increased by 5%",
      },
      {
        name: "Strategic Stockpile",
        description: "Build 1-year strategic stockpile",
        parameters: { stockpile_months: 12, capital_required: 500000000 },
        impact_summary: "Supply security improved significantly",
      },
      {
        name: "Domestic Production",
        description: "Develop domestic production capacity",
        parameters: { domestic_capacity_percent: 0.3, timeframe_years: 5 },
        impact_summary: "Long-term supply security improvement",
      },
    ]

    for (const scenario of scenarios) {
      await db.collection("scenarios").insertOne({
        mineral_id: mineral._id.toString(),
        ...scenario,
        created_at: new Date(),
      })
    }
  }

  console.log("[v0] Comprehensive data seeding completed successfully!")
}

// Run seeding
seedComprehensiveData().catch((error) => {
  console.error("[v0] Seeding failed:", error)
  process.exit(1)
})
