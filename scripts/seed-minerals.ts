// Load environment variables from .env.local for standalone script runs
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { getDatabase } from "../lib/mongodb"
import type { Mineral } from "../lib/types/mineral"

async function seedMinerals() {
  const db = await getDatabase()

  const minerals: Omit<Mineral, "_id">[] = [
    {
      name: "Lithium",
      symbol: "Li",
      category: "energy_transition",
      criticality_score: 95,
      applications: ["EV Batteries", "Energy Storage", "Ceramics", "Pharmaceuticals"],
      value_chain_stage: ["Ore", "Concentrate", "Carbonate", "Hydroxide"],
      hs_codes: [
        {
          code: "283691",
          chapter: "28",
          description: "Lithium carbonates",
          form: "compound",
          valid_from: new Date("2020-01-01"),
        },
        {
          code: "283692",
          chapter: "28",
          description: "Lithium oxide and hydroxide",
          form: "compound",
          valid_from: new Date("2020-01-01"),
        },
        {
          code: "260110",
          chapter: "26",
          description: "Lithium ores and concentrates",
          form: "ore",
          valid_from: new Date("2020-01-01"),
        },
      ],
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: "Cobalt",
      symbol: "Co",
      category: "energy_transition",
      criticality_score: 92,
      applications: ["Battery Cathodes", "Superalloys", "Magnets", "Catalysts"],
      value_chain_stage: ["Ore", "Concentrate", "Metal", "Alloy"],
      hs_codes: [
        {
          code: "810520",
          chapter: "81",
          description: "Cobalt mattes and other intermediate products",
          form: "concentrate",
          valid_from: new Date("2020-01-01"),
        },
        {
          code: "810590",
          chapter: "81",
          description: "Unwrought cobalt",
          form: "refined",
          valid_from: new Date("2020-01-01"),
        },
      ],
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: "Rare Earth Elements",
      symbol: "REE",
      category: "rare_earth",
      criticality_score: 98,
      applications: ["Permanent Magnets", "Wind Turbines", "Electronics", "Defense"],
      value_chain_stage: ["Ore", "Oxide", "Metal", "Alloy"],
      hs_codes: [
        {
          code: "280530",
          chapter: "28",
          description: "Rare-earth metals, scandium and yttrium",
          form: "refined",
          valid_from: new Date("2020-01-01"),
        },
        {
          code: "284610",
          chapter: "28",
          description: "Cerium compounds",
          form: "compound",
          valid_from: new Date("2020-01-01"),
        },
      ],
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: "Nickel",
      symbol: "Ni",
      category: "base_metal",
      criticality_score: 85,
      applications: ["Stainless Steel", "EV Batteries", "Superalloys", "Electroplating"],
      value_chain_stage: ["Ore", "Concentrate", "Matte", "Metal"],
      hs_codes: [
        {
          code: "750210",
          chapter: "75",
          description: "Nickel, not alloyed",
          form: "refined",
          valid_from: new Date("2020-01-01"),
        },
        {
          code: "260400",
          chapter: "26",
          description: "Nickel ores and concentrates",
          form: "ore",
          valid_from: new Date("2020-01-01"),
        },
      ],
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: "Graphite",
      symbol: "C",
      category: "industrial",
      criticality_score: 88,
      applications: ["Battery Anodes", "Refractories", "Lubricants", "Steel Production"],
      value_chain_stage: ["Natural", "Synthetic", "Spherical"],
      hs_codes: [
        {
          code: "250410",
          chapter: "25",
          description: "Natural graphite",
          form: "ore",
          valid_from: new Date("2020-01-01"),
        },
        {
          code: "380110",
          chapter: "38",
          description: "Artificial graphite",
          form: "refined",
          valid_from: new Date("2020-01-01"),
        },
      ],
      created_at: new Date(),
      updated_at: new Date(),
    },
  ]

  await db.collection<Mineral>("minerals").deleteMany({})
  await db.collection<Mineral>("minerals").insertMany(minerals)

  console.log(`Seeded ${minerals.length} minerals`)
}

seedMinerals()
  .then(() => console.log("Seeding complete"))
  .catch(console.error)
