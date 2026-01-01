import { MongoClient, type Db } from "mongodb"

// If MONGODB_URI isn't set, try to load `.env.local` (helpful when running scripts directly)
if (!process.env.MONGODB_URI) {
  try {
    // Use require here so missing optional dependency won't crash (we'll throw below if still missing)
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const dotenv = require("dotenv")
    dotenv.config({ path: ".env.local" })
  } catch (e) {
    // dotenv not installed; will check env var below and throw a helpful error
  }
}

const uri = process.env.MONGODB_URI
if (!uri) {
  throw new Error("Please add your MongoDB URI to .env.local or set MONGODB_URI in the environment")
}
const options = {}

let client: MongoClient
let clientPromise: Promise<MongoClient>

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined
}

if (process.env.NODE_ENV === "development") {
  if (!global._mongoClientPromise) {
    client = new MongoClient(uri, options)
    global._mongoClientPromise = client.connect()
  }
  clientPromise = global._mongoClientPromise
} else {
  client = new MongoClient(uri, options)
  clientPromise = client.connect()
}

export default clientPromise

export async function getDatabase(): Promise<Db> {
  const client = await clientPromise
  return client.db("critical_minerals")
}

// Backwards-compatible alias used across older modules
export const getDb = getDatabase
