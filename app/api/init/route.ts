import { DatabaseBootstrap } from "@/lib/db-bootstrap"
import { getDatabase } from "@/lib/mongodb"

export async function GET() {
  try {
    // Check if already initialized
    const isInitialized = await DatabaseBootstrap.isInitialized()
    if (isInitialized) {
      return Response.json({
        status: "already_initialized",
        message: "Database is already set up",
      })
    }

    // Run bootstrap
    await DatabaseBootstrap.initialize()

    // Seed minimal data if empty
    const db = await getDatabase()
    const mineralCount = await db.collection("minerals").countDocuments()

    if (mineralCount === 0) {
      // Call the local function directly instead of using `this` (module scope has no `this`).
      await seedMinimalData(db)
    }

    return Response.json({
      status: "initialized",
      message: "Database initialized successfully",
      timestamp: new Date().toISOString(),
    })
  } catch (error: any) {
    console.error("[v0] Initialization error:", error)
    return Response.json(
      {
        status: "error",
        message: error.message || "Failed to initialize database",
      },
      { status: 500 },
    )
  }
}

async function seedMinimalData(db: any) {
  // Seed core minerals
  const minerals = [
    {
      name: "Lithium",
      hs_code: "280540",
      hs_codes: ["280540", "280549"],
      description: "Lithium metal and salts",
      applications: ["Batteries", "Electronics", "Aerospace"],
      criticality_score: 0.95,
      created_at: new Date(),
    },
    {
      name: "Cobalt",
      hs_code: "810510",
      hs_codes: ["810510", "810520"],
      description: "Cobalt metal and compounds",
      applications: ["Batteries", "Catalysts", "Alloys"],
      criticality_score: 0.92,
      created_at: new Date(),
    },
    {
      name: "Nickel",
      hs_code: "750110",
      hs_codes: ["750110", "750120"],
      description: "Nickel metal and ore",
      applications: ["Batteries", "Stainless steel", "Plating"],
      criticality_score: 0.85,
      created_at: new Date(),
    },
    {
      name: "Rare Earth Elements",
      hs_code: "280530",
      hs_codes: ["280530", "280540"],
      description: "Lanthanides and scandium",
      applications: ["Magnets", "Electronics", "Catalysts"],
      criticality_score: 0.98,
      created_at: new Date(),
    },
    {
      name: "Copper",
      hs_code: "740110",
      hs_codes: ["740110", "740120"],
      description: "Copper metal and ore",
      applications: ["Electrical", "Construction", "Transportation"],
      criticality_score: 0.78,
      created_at: new Date(),
    },
  ]

  await db.collection("minerals").insertMany(minerals)
  console.log("[v0] Seeded 5 core minerals")
}
