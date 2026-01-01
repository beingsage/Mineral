# Ministry Features Deployment Guide

## Quick Start

### 1. Enable Ministry Dashboard
The Ministry features are already integrated into the main dashboard:

```bash
# Navigate to the application
http://localhost:3000

# Select any mineral
# Click on "Ministry" tab at the top
```

### 2. Initialize Data
Run the comprehensive seeding script:

```bash
npm run seed:comprehensive
```

This creates:
- 5+ critical minerals with full metadata
- 36+ months of realistic trade data
- Supply chain node information
- Strategic reserve allocations
- Geopolitical risk indicators

### 3. Test Features

#### Test Geopolitical Cascade:
```bash
curl -X POST http://localhost:3000/api/advanced/geopolitical-cascade \
  -H "Content-Type: application/json" \
  -d '{
    "trigger_country": "China",
    "event_type": "sanctions",
    "severity": 75,
    "affected_minerals": ["lithium", "cobalt"]
  }'
```

#### Test Reserve Optimization:
```bash
curl -X GET http://localhost:3000/api/advanced/strategic-reserves/[mineralId]
```

#### Test Resilience Assessment:
```bash
curl -X GET http://localhost:3000/api/advanced/supply-chain-resilience/[mineralId]
```

## Production Deployment

### Environment Setup

```bash
# Set MongoDB connection
MONGODB_URI=mongodb+srv://[username]:[password]@cluster.mongodb.net/[database]

# Set Node environment
NODE_ENV=production

# Optional: Set API rate limits
API_RATE_LIMIT=1000
API_RATE_WINDOW=3600
```

### Database Initialization

```bash
# Auto-initialize on first deployment
curl -X GET http://[your-domain]/api/init

# Creates all indexes and collections
# Seeds default data if needed
```

### Scaling Considerations

For government/ministry use with multiple users:

1. **Increase MongoDB connection pool**: `maxPoolSize=100`
2. **Enable caching**: Redis for forecast/risk caching
3. **Load balancing**: Deploy multiple app instances
4. **Monitoring**: Set up alerts for:
   - API latency >5 seconds
   - Cascade analysis failures
   - Data pipeline delays
   - Reserve optimization errors

### Performance Tuning

```javascript
// config/production.js
{
  mongodb: {
    maxPoolSize: 100,
    maxIdleTimeMS: 45000,
    retryWrites: true
  },
  cache: {
    ttl: 3600, // 1 hour for forecast data
    keyPrefix: 'mineral-'
  },
  batch: {
    cascadeAnalysis: 5, // parallel analyses
    reserveOptimization: 3,
    resilienceScoring: 10
  }
}
```

### Security for Ministry Use

```bash
# Enable authentication (if deploying to government network)
AUTH_PROVIDER=oauth2
AUTH_ENDPOINT=https://your-idp.gov/oauth

# Set CORS for ministry domains only
ALLOWED_ORIGINS=https://ministry.gov,https://policy.gov

# Enable audit logging
AUDIT_LOG_ENABLED=true
AUDIT_LOG_LEVEL=info
```

## Feature-Specific Deployment

### Geopolitical Cascade Engine

**Dependencies**: 
- Trade flow data (from DGCIS/IBM/TRADESTAT)
- Mineral applications data
- Supply chain node locations

**Setup**:
```bash
# Populate supply chain nodes
npm run seed:supply-chain-nodes

# Initialize geopolitical risk database
npm run init:geopolitical-data
```

### Strategic Reserve Optimization

**Dependencies**:
- Current reserve quantities
- Historical price data (12+ months)
- Volatility indices
- Demand forecasts

**Setup**:
```bash
# Initialize strategic reserves collection
npm run init:strategic-reserves

# Load reserve quantities
npm run load:reserve-quantities
```

### Supply Chain Resilience Dashboard

**Dependencies**:
- Complete supply chain mapping
- Supplier diversity data
- Processing facility information
- Transportation network data

**Setup**:
```bash
# Map supply chain network
npm run init:supply-chain-network

# Calculate initial resilience scores
npm run calculate:resilience-baseline
```

## Monitoring & Maintenance

### Daily Checks
```bash
# Check system health
curl -X GET http://localhost:3000/api/health

# Verify all pipelines running
curl -X GET http://localhost:3000/api/system/health
```

### Weekly Tasks
- Review audit logs for anomalies
- Verify data freshness (trade data should be <7 days old)
- Check storage usage
- Monitor API response times

### Monthly Tasks
- Update geopolitical risk indicators
- Refresh trade data from sources
- Recalculate resilience baselines
- Review and archive old scenarios

## Troubleshooting

### Cascade Analysis Returning Empty Results

**Cause**: No trade data for affected minerals
**Solution**:
```bash
npm run seed:trade-data --mineral=lithium
```

### Reserve Optimization Too Conservative

**Cause**: High default volatility settings
**Solution**: Adjust volatility weights in config:
```javascript
// lib/services/strategic-reserve-optimization.ts
VOLATILITY_THRESHOLDS = {
  low: 0.25,      // Adjust from 0.3
  medium: 0.45,   // Adjust from 0.5
  high: 0.65,     // Adjust from 0.7
}
```

### Resilience Score Not Updating

**Cause**: Stale supply chain node data
**Solution**:
```bash
# Force recalculation
curl -X POST http://localhost:3000/api/advanced/supply-chain-resilience/[mineralId] \
  -d '{"force_recalculate": true}'
```

## User Access & Training

### Ministry Dashboard Access Levels

1. **View-Only**: Can view all dashboards and reports
2. **Analyst**: Can generate new analyses, view history
3. **Admin**: Can configure data sources, manage users, set alerts

### Training Required

- Interpreting cascade nodes and impact levels
- Understanding resilience component scores
- Using reserve optimization recommendations
- Running stress test scenarios
- Exporting and presenting reports

## Support & Updates

**Report Issues**:
```bash
# Create issue with system diagnostics
npm run report:issue -- "issue description"
```

**Check for Updates**:
```bash
npm run check:updates
npm run update:system
```

---

**System Version**: 2.0 (Ministry Edition)
**Last Updated**: 2024
**Support**: contact-ministry@system.gov
