import dotenv from "dotenv"
dotenv.config()

import { PipelineOrchestrator } from "../lib/services/pipeline-orchestrator"

const mineralId = process.argv[2]
if (!mineralId) {
  console.error("Usage: tsx scripts/run-master-pipeline.ts <mineralId>")
  process.exit(1)
}

async function main() {
  try {
    const orchestrator = new PipelineOrchestrator()
    console.log(`Running master pipeline for ${mineralId}`)
    const result = await orchestrator.runMasterPipeline(mineralId)
    console.log("Master pipeline result:", JSON.stringify(result, null, 2))
  } catch (err) {
    console.error("Master pipeline failed:", err)
    process.exit(1)
  }
}

main()
