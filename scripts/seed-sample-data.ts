// Load environment variables from .env.local for standalone script runs
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { getDatabase } from "../lib/mongodb"
import type { TradeData, Mineral } from "../lib/types/mineral"

async function seedSampleData() {
  const db = await getDatabase()

  const minerals = await db.collection<Mineral>("minerals").find().toArray()

  if (minerals.length === 0) {
    console.log("No minerals found. Run seed-minerals.ts first.")
    return
  }

  const tradeData: Omit<TradeData, "_id">[] = []
  const countries = ["China", "Australia", "Chile", "Indonesia", "South Africa", "USA", "Canada"]

  for (const mineral of minerals) {
    const baseDate = new Date("2022-01-01")

    for (let month = 0; month < 24; month++) {
      const date = new Date(baseDate)
      date.setMonth(date.getMonth() + month)

      for (const country of countries.slice(0, 5)) {
        const baseVolume = Math.random() * 10000 + 5000
        const seasonalFactor = 1 + 0.2 * Math.sin((month / 12) * 2 * Math.PI)
        const trendFactor = 1 + month * 0.01

        const volume = baseVolume * seasonalFactor * trendFactor
        const unitPrice = 50 + Math.random() * 100
        const value = volume * unitPrice

        tradeData.push({
          mineral_id: mineral._id!.toString(),
          hs_code: mineral.hs_codes[0].code,
          trade_type: "import",
          partner_country: country,
          quantity: Math.round(volume),
          quantity_unit: "MT",
          value_usd: Math.round(value),
          date,
          source: "dgcis",
          created_at: new Date(),
        })
      }

      const exportVolume = Math.random() * 1000 + 500
      tradeData.push({
        mineral_id: mineral._id!.toString(),
        hs_code: mineral.hs_codes[0].code,
        trade_type: "export",
        partner_country: countries[Math.floor(Math.random() * countries.length)],
        quantity: Math.round(exportVolume),
        quantity_unit: "MT",
        value_usd: Math.round(exportVolume * (60 + Math.random() * 120)),
        date,
        source: "dgcis",
        created_at: new Date(),
      })
    }
  }

  await db.collection<TradeData>("trade_data").deleteMany({})
  await db.collection<TradeData>("trade_data").insertMany(tradeData)

  console.log(`Seeded ${tradeData.length} trade records`)
}

seedSampleData()
  .then(() => console.log("Sample data seeding complete"))
  .catch(console.error)
