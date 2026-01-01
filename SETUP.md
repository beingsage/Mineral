# Setup Guide



## Step-by-Step Installation

### 1. Install Dependencies

```bash
npm install
```

This will install all required packages including:
- Next.js 16 with React 19
- MongoDB driver
- Recharts for data visualization
- Shadcn UI components
- TypeScript support

### 2. Configure MongoDB

You need a MongoDB database. Choose one of these options:

#### Option A: Local MongoDB

Install MongoDB locally and run:

```bash
mongod --dbpath /path/to/data
```

Then create `.env.local`:

```env
MONGODB_URI=mongodb://localhost:27017/critical_minerals
```

#### Option B: MongoDB Atlas (Cloud)

1. Create a free account at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Create a new cluster
3. Get your connection string
4. Create `.env.local`:

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/critical_minerals?retryWrites=true&w=majority
```

### 3. Seed the Database

Run these commands in order:

```bash
# Seed critical minerals (Lithium, Cobalt, REE, Nickel, Graphite)
npm run seed:minerals

# Seed sample trade data (24 months of import/export records)
npm run seed:data

# Create database indexes for performance
npm run db:indexes
```

Or run all at once:

```bash
npm run seed:all && npm run db:indexes
```

For a larger comprehensive seed (full sample dataset):

```bash
# Comprehensive seed (adds trade data, scenarios, risks, etc.)
npm run seed:comprehensive
```

### 4. Start the Application

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## What Gets Seeded

### Minerals (5 critical minerals)
- **Lithium**: EV batteries, energy storage
- **Cobalt**: Battery cathodes, superalloys
- **Rare Earth Elements**: Permanent magnets, electronics
- **Nickel**: Stainless steel, EV batteries
- **Graphite**: Battery anodes, refractories

### Sample Trade Data
- 24 months of import/export records
- 5 partner countries per mineral
- Realistic seasonal patterns and trends
- Total: ~3,000 trade records

## Environment Variables

The system requires only one environment variable:

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGODB_URI` | Yes | MongoDB connection string |

Set this in `.env.local` (create from `.env.example`)

## Verification

After setup, verify everything works:

1. Open the app at http://localhost:3000
2. Select "Lithium" from the dropdown
3. You should see the mineral overview with criticality score
4. Click "Risk Analysis" tab and click "Generate Risk"
5. Click "Forecasting" tab and click "Generate Forecast"
6. Click "Scenarios" tab to run policy simulations

If all these work, your system is properly configured!

## Troubleshooting

### Cannot connect to MongoDB

**Error:** `MongoServerError: connect ECONNREFUSED`

**Solution:** Ensure MongoDB is running. For local MongoDB:
```bash
mongod --dbpath /path/to/data
```

For MongoDB Atlas, check your connection string and IP whitelist.

### Seeding fails

**Error:** `Collection already exists`

**Solution:** This is normal if you run seed scripts multiple times. They automatically clear existing data.

### No data showing in UI

**Problem:** Dashboard is empty after selecting a mineral

**Solution:** Make sure you ran the seed scripts:
```bash
npm run seed:all
```

### Missing dependencies

**Error:** `Cannot find module 'mongodb'`

**Solution:** Reinstall dependencies:
```bash
rm -rf node_modules package-lock.json
npm install
```

## Production Deployment

### Environment Setup

1. Set `NODE_ENV=production`
2. Use production MongoDB cluster (not localhost)
3. Create database indexes for performance
4. Enable authentication on MongoDB

### Build and Deploy

```bash
npm run build
npm start
```

Or deploy to Vercel:

```bash
vercel deploy --prod
```

Make sure to set `MONGODB_URI` in Vercel environment variables.

## Next Steps

After setup:

1. Read `README.md` for system architecture
2. Review `docs/API.md` for API documentation
3. Explore the dashboard and try different minerals
4. Run scenario simulations
5. Integrate with real trade data sources

## Support

For issues:
- Check the troubleshooting section above
- Review MongoDB connection logs
- Verify environment variables are set correctly
- Ensure you're using Node.js 18+
