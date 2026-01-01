// Load environment variables from .env.local for standalone script runs
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { getDatabase } from "../lib/mongodb"
import type { GSTMineralData, IBMProductionData, GSIGeologicalData } from "../lib/types/state-extraction"

async function seedStateExtractionData() {
  const db = await getDatabase()

  console.log("Seeding state extraction data...")

  // Seed GST mineral data
  const gstData = generateGSTData()
  await db.collection("gst_mineral_data").deleteMany({})
  await db.collection("gst_mineral_data").insertMany(gstData as any)
  console.log(`Seeded ${gstData.length} GST mineral records`)

  // Seed IBM production data
  const ibmData = generateIBMProductionData()
  await db.collection("ibm_production_data").deleteMany({})
  await db.collection("ibm_production_data").insertMany(ibmData as any)
  console.log(`Seeded ${ibmData.length} IBM production records`)

  // Seed GSI geological data
  const gsiData = generateGSIGeologicalData()
  await db.collection("gsi_geological_data").deleteMany({})
  await db.collection("gsi_geological_data").insertMany(gsiData as any)
  console.log(`Seeded ${gsiData.length} GSI geological records`)

  console.log("State extraction data seeding complete!")
}

function generateGSTData(): GSTMineralData[] {
  const states = [
    { code: "OD", name: "Odisha" },
    { code: "JH", name: "Jharkhand" },
    { code: "CG", name: "Chhattisgarh" },
    { code: "KA", name: "Karnataka" },
    { code: "RJ", name: "Rajasthan" },
    { code: "MP", name: "Madhya Pradesh" },
    { code: "AP", name: "Andhra Pradesh" },
    { code: "TS", name: "Telangana" },
  ]

  const chapters = [
    { code: "25", description: "Salt; sulphur; earths and stone; plastering materials, lime and cement" },
    { code: "26", description: "Ores, slag and ash" },
    { code: "27", description: "Mineral fuels, mineral oils and products of their distillation" },
  ]

  const minerals25 = ["2601", "2602", "2603", "2604", "2605", "2606", "2607", "2608", "2609"]
  const minerals26 = ["2610", "2611", "2612", "2613", "2614", "2615", "2616", "2617"]
  const minerals27 = ["2701", "2702", "2703", "2704", "2705", "2706", "2707", "2708", "2709", "2710"]

  const data: GSTMineralData[] = []
  const startDate = new Date("2020-01-01")

  for (let year = 2020; year <= 2024; year++) {
    for (const state of states) {
      for (const chapter of chapters) {
        const hsnCodes = chapter.code === "25" ? minerals25 : chapter.code === "26" ? minerals26 : minerals27

        for (const hsn of hsnCodes) {
          for (let quarter = 1; quarter <= 4; quarter++) {
            const baseValue = Math.random() * 500 + 100
            const seasonalFactor = 1 + 0.15 * Math.sin((quarter / 4) * 2 * Math.PI)
            const trendFactor = 1 + (year - 2020) * 0.08

            const taxableValue = baseValue * seasonalFactor * trendFactor * 100 // Crore
            const taxRate = chapter.code === "27" ? 0.18 : chapter.code === "26" ? 0.12 : 0.05

            const integratedTax = taxableValue * taxRate * 0.5
            const centralTax = taxableValue * taxRate * 0.25
            const stateTax = taxableValue * taxRate * 0.25
            const cess = taxableValue * 0.01

            const taxPeriod = `${year}-${String(quarter * 3).padStart(2, "0")}` // Format as YYYY-MM

            data.push({
              hsn_code: hsn,
              chapter: chapter.code,
              description: chapter.description,
              state_code: state.code,
              state_name: state.name,
              tax_period: taxPeriod,
              total_collection_crore_inr: integratedTax + centralTax + stateTax + cess,
              total_cess_crore_inr: cess,
              taxpayer_count: Math.floor(Math.random() * 50) + 20,
              return_filed_count: Math.floor(Math.random() * 45) + 18,
              taxable_value_crore_inr: taxableValue,
              integrated_tax_collected: integratedTax,
              central_tax_collected: centralTax,
              state_tax_collected: stateTax,
              cess_collected: cess,
              import_value_crore_inr: taxableValue * 0.1,
              domestic_value_crore_inr: taxableValue * 0.9,
              export_value_crore_inr: 0,
              created_at: new Date(),
            })
          }
        }
      }
    }
  }

  return data
}

function generateIBMProductionData(): IBMProductionData[] {
  const stateDistricts: Record<string, string[]> = {
    OD: ["Sundergarh", "Keonjhar", "Jajpur", "Koraput", "Rayagada"],
    JH: ["Ranchi", "Seraikela Kharsawan", "West Singhbhum", "Dhanbad", "Bokaro"],
    CG: ["Raipur", "Durg", "Bilaspur", "Rajnandgaon", "Kanker"],
    KA: ["Bellary", "Chitradurga", "Davanagere", "Uttar Kannada", "Chikkamagaluru"],
    RJ: ["Udaipur", "Chittorgarh", "Bhilwara", "Jaipur", "Alwar"],
    MP: ["Balaghat", "Chhindwara", "Rewa", "Satna", "Jabalpur"],
    AP: ["Visakhapatnam", "East Godavari", "Kurnool", "Anantapur", "Kadapa"],
    TS: ["Karimnagar", "Khammam", "Warangal", "Nalgonda", "Medak"],
  }

  const minerals = [
    { id: "iron_ore", name: "Iron Ore", basePrice: 4500 },
    { id: "bauxite", name: "Bauxite", basePrice: 2800 },
    { id: "manganese_ore", name: "Manganese Ore", basePrice: 15000 },
    { id: "coal", name: "Coal", basePrice: 1500 },
    { id: "limestone", name: "Limestone", basePrice: 800 },
    { id: "copper_ore", name: "Copper Ore", basePrice: 85000 },
    { id: "lead_ore", name: "Lead Ore", basePrice: 45000 },
    { id: "zinc_ore", name: "Zinc Ore", basePrice: 55000 },
  ]

  const data: IBMProductionData[] = []

  for (const state of Object.keys(stateDistricts)) {
    const districts = stateDistricts[state]

    for (const district of districts) {
      // Select 2-4 minerals per district
      const numMinerals = Math.floor(Math.random() * 3) + 2
      const selectedMinerals = minerals.sort(() => Math.random() - 0.5).slice(0, numMinerals)

          for (const mineral of selectedMinerals) {
            for (let year = 2020; year <= 2024; year++) {
              for (let quarter = 1; quarter <= 4; quarter++) {
                const baseQuantity = Math.random() * 1000000 + 500000
                const trendFactor = 1 + (year - 2020) * 0.05
                const seasonalVariation = Math.random() * 0.2 - 0.1

                const productionQuantity = Math.round(baseQuantity * trendFactor * (1 + seasonalVariation))
                const saleValue = Math.round((productionQuantity / 1000) * mineral.basePrice)

                // 70% regular, 30% captive
                const productionType = Math.random() > 0.3 ? "regular" : "captive"
                const workingStatus = Math.random() > 0.15 ? "working" : "non_working"

                data.push({
                  mineral_id: mineral.id,
                  mineral_name: mineral.name,
                  state: state,
                  district: district,
                  mine_name: `${district} ${mineral.name} Mine ${Math.floor(Math.random() * 10) + 1}`,
                  mine_owner: `Company ${Math.floor(Math.random() * 20) + 1}`,
                  production_quantity: productionQuantity,
                  unit: "MT",
                  sale_value_crore_inr: saleValue,
                  royalties_paid_crore_inr: saleValue * 0.12,
                  employment_count: Math.floor(Math.random() * 500) + 50,
                  area_hectares: Math.floor(Math.random() * 500) + 50,
                  production_type: productionType as "regular" | "captive" | "associated",
                  working_status: workingStatus as "working" | "non_working" | "temporary_discontinued" | "permanent_discontinued",
                  year: year,
                  quarter: `Q${quarter}`,
                  created_at: new Date(),
                })
              }
            }
          }
    }
  }

  return data
}

function generateGSIGeologicalData(): GSIGeologicalData[] {
  const stateBlocks: Record<string, Array<{ district: string; blocks: string[] }>> = {
    OD: [
      { district: "Sundergarh", blocks: ["Bisra", "Bargaon", "Kachhur", "Lahunipada"] },
      { district: "Keonjhar", blocks: ["Joda", "Barbadel", "Kamarposi", "Bolani"] },
      { district: "Jajpur", blocks: ["Sukinda", "Tomka", "Kalinga"] },
    ],
    JH: [
      { district: "West Singhbumah", blocks: ["Chaibasa", "Kiriburu", "Meghahatuburu"] },
      { district: "Ranchi", blocks: ["Muri", "Tundu", "Sukra"] },
      { district: "Dhanbad", blocks: ["Jharia", "Bokaro", "Chas"] },
    ],
    CG: [
      { district: "Durg", blocks: ["Rajgaon", "Arjunda", "Dondi"] },
      { district: "Raipur", blocks: ["Abhanpur", "Arang", "Dharsiwa"] },
    ],
    KA: [
      { district: "Bellary", blocks: ["Sandur", "Hospet", "Kurugodu"] },
      { district: "Chitradurga", blocks: ["Challakere", "Hiriyur", "Molakalmuru"] },
    ],
    RJ: [
      { district: "Udaipur", blocks: ["Gogunda", "Kherwara", "Sarada"] },
      { district: "Chittorgarh", blocks: ["Begun", "Nimbahera", "Chhotasigner"] },
    ],
  }

  const resourceCategories = ["measured", "indicated", "inferred", "speculative"] as const

  const minerals = [
    { id: "iron_ore", name: "Iron Ore", basePrice: 4500 },
    { id: "bauxite", name: "Bauxite", basePrice: 2800 },
    { id: "manganese_ore", name: "Manganese Ore", basePrice: 15000 },
    { id: "coal", name: "Coal", basePrice: 1500 },
    { id: "limestone", name: "Limestone", basePrice: 800 },
    { id: "copper_ore", name: "Copper Ore", basePrice: 85000 },
  ]

  const data: GSIGeologicalData[] = []

  for (const state of Object.keys(stateBlocks)) {
    const districts = stateBlocks[state]

    for (const districtInfo of districts) {
      // Select 2-3 minerals per district
      const numMinerals = Math.floor(Math.random() * 2) + 2
      const selectedMinerals = minerals.sort(() => Math.random() - 0.5).slice(0, numMinerals)

      for (const mineral of selectedMinerals) {
        for (const block of districtInfo.blocks.slice(0, 2)) {
          // Determine resource category (most blocks will have inferred resources)
          const rand = Math.random()
          const resourceCategory = rand > 0.7 ? "indicated" : rand > 0.4 ? "inferred" : "measured"

          // Resource quantity varies by category
          const baseQuantity = Math.pow(10, Math.random() * 3 + 5) // 100,000 to 100,000,000 tons
          const categoryMultiplier = resourceCategory === "measured" ? 0.3 : resourceCategory === "indicated" ? 0.5 : 1.0

          const resourceQuantity = Math.round(baseQuantity * categoryMultiplier)

          // Grade varies
          const grade = mineral.id === "iron_ore" ? 55 + Math.random() * 15 : Math.random() * 40 + 30

          // Associated minerals
          const associatedMinerals: string[] = []
          if (mineral.id === "iron_ore" && Math.random() > 0.5) {
            associatedMinerals.push("manganese_ore")
          }
          if (mineral.id === "bauxite" && Math.random() > 0.6) {
            associatedMinerals.push("limestone")
          }
          if (mineral.id === "coal" && Math.random() > 0.5) {
            associatedMinerals.push("shale")
          }

          // Infrastructure availability
          const infrastructureOptions: string[] = []
          if (Math.random() > 0.4) infrastructureOptions.push("rail")
          if (Math.random() > 0.5) infrastructureOptions.push("road")
          if (Math.random() > 0.7) infrastructureOptions.push("power")
          if (Math.random() > 0.8) infrastructureOptions.push("port")

          data.push({
            mineral_id: mineral.id,
            state: state,
            district: districtInfo.district,
            block_name: block,
            resource_category: resourceCategory,
            resource_quantity_metric_tons: resourceQuantity,
            average_grade_percent: `${Math.round(grade * 10) / 10}%`,
            exploration_status: Math.random() > 0.3 ? "detailed_exploration" : "general_exploration",
            geological_report_date: new Date(),
            estimated_recoverable_percent: Math.round((60 + Math.random() * 20) * 10) / 10,
            associated_minerals: associatedMinerals,
            infrastructure_availability: infrastructureOptions,
            created_at: new Date(),
          })
        }
      }
    }
  }

  return data
}

seedStateExtractionData()
  .then(() => console.log("State extraction data seeding complete"))
  .catch(console.error)

