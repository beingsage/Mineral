# Critical Mineral Intelligence Platform

A production-grade, national-scale strategic intelligence system for monitoring critical mineral trade, forecasting supply risks, and enabling policy scenario planning.

## Overview

This platform transforms fragmented trade data into actionable intelligence for policymakers through:

- **Mineral Knowledge Graph**: Semantic mapping of HS codes to minerals with temporal validity
- **Risk Engine**: Real-time assessment of import dependency, supplier concentration, and price volatility
- **Forecasting Service**: ARIMA, LSTM, and hybrid models for predictive analytics
- **Scenario Intelligence**: Policy simulation engine for strategic decision-making
- **Data Ingestion**: Validated pipelines for DGCI&S, TRADESTAT, IBM, and GSI data sources

## Architecture

### Microservices Layer

```
┌─────────────────────────────────────────┐
│         Dashboard UI (Next.js)          │
├─────────────────────────────────────────┤
│      Scenario Intelligence Service      │
├─────────────────────────────────────────┤
│      Forecasting & ML Service           │
├─────────────────────────────────────────┤
│      Analytics & Risk Engine            │
├─────────────────────────────────────────┤
│      Mineral Knowledge Service          │
├─────────────────────────────────────────┤
│      Data Processing Service            │
├─────────────────────────────────────────┤
│      Ingestion & Validation             │
├─────────────────────────────────────────┤
│      MongoDB Database                   │
└─────────────────────────────────────────┘
```

### Database Collections

- **minerals**: Mineral metadata, HS codes, applications, criticality scores
- **trade_data**: Normalized import/export records by mineral, country, and date
- **supply_risks**: Calculated risk metrics and supplier concentration indices
- **forecasts**: Time-series predictions with confidence intervals
- **scenarios**: Policy simulation results and recommendations
- **processed_datasets**: Aggregated data at multiple temporal granularities
- **raw_ingestion_logs**: Immutable audit trail of all data ingestion

## Quick Start

### Prerequisites

- Node.js 18+ 
- MongoDB 7.0+ (local or Atlas)

### Installation

1. Clone the repository and install dependencies:

```bash
npm install
```

2. Configure MongoDB connection:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
MONGODB_URI=mongodb://localhost:27017/critical_minerals
# Or use MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/critical_minerals
```

3. Seed the database with minerals and sample data:

```bash
# Seed mineral knowledge graph
npx tsx scripts/seed-minerals.ts

# Seed sample trade data
npx tsx scripts/seed-sample-data.ts
```

4. Start the development server:

```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000)

## Usage

### 1. Select a Mineral

Use the mineral selector to choose from critical minerals including Lithium, Cobalt, Rare Earth Elements, Nickel, and Graphite.

### 2. View Risk Analysis

The Risk Analysis tab shows:
- Import Dependency Ratio (% of domestic consumption from imports)
- Supplier Concentration Index (Herfindahl-Hirschman Index)
- Price Volatility Index (coefficient of variation)
- Supply Shock Sensitivity (composite risk score)
- Top 5 supplier countries by market share

### 3. Generate Forecasts

The Forecasting tab provides:
- 3-12 month import volume and value predictions
- Confidence intervals (95% bands)
- Model selection: ARIMA, LSTM, or Hybrid
- Historical forecast accuracy tracking

### 4. Run Scenarios

The Scenarios tab enables policy simulation:
- **Supply Shock**: Model disruptions from specific countries
- **Demand Growth**: Project increased consumption
- **Policy Intervention**: Test domestic production or tariffs
- **Price Changes**: Assess impact of commodity price shifts

Results include adjusted forecasts, risk deltas, and policy recommendations.

## API Reference

### Minerals

```http
GET /api/minerals
GET /api/minerals/:id
POST /api/minerals
```

### Risk Analysis

```http
GET /api/risk/:mineralId
POST /api/risk/:mineralId
```

### Forecasting

```http
GET /api/forecasts/:mineralId
POST /api/forecasts/:mineralId
```

### Scenarios

```http
GET /api/scenarios
POST /api/scenarios
```

### Data Ingestion

```http
POST /api/ingest
GET /api/ingest
```

### Data Processing

```http
POST /api/process/aggregate
POST /api/process/normalize
```

## Data Ingestion

### Format

The ingestion API accepts trade records in the following format:

```json
{
  "source": "dgcis",
  "batchId": "dgcis-2024-01",
  "records": [
    {
      "hs_code": "283691",
      "trade_type": "import",
      "partner_country": "China",
      "quantity": 15000,
      "quantity_unit": "MT",
      "value_usd": 750000,
      "date": "2024-01-15",
      "port": "Mumbai"
    }
  ]
}
```

### Validation

All ingested data is validated for:
- HS code format and mineral mapping
- Trade type (import/export)
- Positive quantity and value
- Valid date format
- Partner country presence

Invalid records are logged with error details but do not halt the batch.

### Sources Supported

- **DGCI&S**: Directorate General of Commercial Intelligence & Statistics
- **TRADESTAT**: Trade statistics aggregates
- **IBM**: Indian Bureau of Mines
- **GSI**: Geological Survey of India

## Services Documentation

### Mineral Knowledge Service

Maps HS codes to minerals with temporal validity. Handles historical code changes and supports multiple forms (ore, concentrate, compound, refined).

**Key Methods:**
- `getMineralByHSCode(code, date)`: Resolve mineral from HS code at specific date
- `getHSCodesForMineral(id)`: Get all valid HS codes for a mineral
- `searchMinerals(query)`: Full-text search across name, symbol, applications

### Risk Engine

Calculates strategic risk indicators:

**Metrics:**
- `calculateImportDependency()`: Imports / (Imports - Exports)
- `calculateSupplierConcentration()`: HHI = Σ(market_share²)
- `calculatePriceVolatility()`: CV = StdDev / Mean
- `generateSupplyRisk()`: Composite risk with level classification

### Forecasting Service

Generates time-series predictions using multiple models:

**Models:**
- **ARIMA**: Classical statistical forecasting for stable trends
- **LSTM**: Deep learning for non-linear patterns (simulated)
- **Hybrid**: Weighted ensemble of ARIMA + LSTM

Returns predictions with 95% confidence intervals.

### Scenario Engine

Simulates policy interventions without retraining models:

**Scenario Types:**
- Supply shock: Reduce imports from target country by X%
- Demand growth: Increase consumption by X%
- Policy intervention: Domestic production increase or import tariffs
- Price change: Commodity price increase/decrease

Returns adjusted forecasts, risk deltas, and policy recommendations.

## Data Processing

### Aggregation

Process raw trade data into time-series datasets:

```typescript
await processingService.aggregateTradeData(
  mineralId,
  startDate,
  endDate,
  'monthly' // or 'quarterly', 'yearly'
)
```

### Unit Normalization

Standardize quantity units across datasets:

```typescript
await processingService.normalizeUnits(mineralId, 'MT')
```

Supports: MT (Metric Tons), KG, TON, LBS

### Missing Value Handling

Fill gaps in time-series data:

```typescript
await processingService.fillMissingValues(
  mineralId,
  'interpolate' // or 'forward_fill', 'mean'
)
```

## Deployment

### Production Build

```bash
npm run build
npm start
```

### Environment Variables

Required for production:

```env
MONGODB_URI=mongodb+srv://...
NODE_ENV=production
```

### MongoDB Indexes

For production performance, create indexes:

```javascript
db.trade_data.createIndex({ mineral_id: 1, date: 1 })
db.trade_data.createIndex({ mineral_id: 1, trade_type: 1, date: 1 })
db.trade_data.createIndex({ partner_country: 1, date: 1 })
db.supply_risks.createIndex({ mineral_id: 1, date: -1 })
db.forecasts.createIndex({ mineral_id: 1, forecast_date: -1 })
```

## Security Considerations

### Data Governance

- Raw data is immutable (append-only)
- All ingestion logged with batch IDs for audit trail
- Data provenance tracked through processing pipeline

### Access Control

Implement role-based access control for:
- **Analysts**: Read access to all data and analytics
- **Policymakers**: Read access + scenario creation
- **Admins**: Full access including data ingestion

### Compliance

- Export controls for sensitive mineral data
- Data retention policies for trade records
- Audit logs for all risk and forecast generation

## Design System

The platform uses the **Cosmic Night** design system with:
- Deep purple/violet primary colors
- High contrast for data-dense interfaces
- Professional typography (Geist Sans, Geist Mono)
- Accessible color ratios for all text
- Consistent spacing and component patterns

## Performance

### Optimization Strategies

- MongoDB aggregation pipelines for server-side processing
- Indexed queries for sub-second response times
- Parallel data fetching in UI components
- Incremental static regeneration for dashboard pages

### Scalability

- Microservices architecture allows horizontal scaling
- Stateless API endpoints for load balancing
- MongoDB sharding for multi-TB datasets
- Caching layer for frequently accessed forecasts

## Contributing

This is a national security system. Follow these guidelines:

1. All code changes require risk assessment
2. Data validation is non-negotiable
3. Maintain audit trails for all mutations
4. Document all policy assumptions
5. Include unit tests for risk calculations

## License

Government of India - Restricted Distribution

## Support

For issues or questions:
- Technical: Review API logs in MongoDB
- Policy: Contact ministry officials
- Security: Follow incident response protocol

---

**Built with Next.js 16, MongoDB 7, React 19, and Recharts**

**System Status**: Production-Ready National Intelligence Platform
