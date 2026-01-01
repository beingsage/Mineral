# Quick Reference: Next Steps to Complete System

## PRIORITY 1: Make Advanced Analytics Tab Complete (30 mins)

Edit `components/advanced-analytics-tab.tsx` - Replace placeholder tabs with actual UI:

```tsx
// In "Horizontal" tab:
- Add GlobalBenchmarkingService UI (button + results display)
- Add DownstreamDemandService UI (chart)
- Add StockpileOptimizationService UI (optimization form)
- Add DomesticCapacityService UI (widget)
- Add GeopoliticalSignalService UI (risk map)

// In "Policy" tab:
- Add AlternativeSourcingService UI (recommendations)
- Add TradeAnomalyDetectionService UI (anomaly list)
- Add PriceVolatilityForecastingService UI (volatility chart)
- Add PolicySimulationService UI (simulation controls)
- Add MultiModalReportingService UI (export buttons)
```

## PRIORITY 2: Create Database Initialization (30 mins)

1. Create `lib/db-init.ts` - Initialize collections and indexes
2. Create `app/api/init-db/route.ts` - Endpoint to trigger initialization
3. Call in `lib/mongodb.ts` constructor on first connection

## PRIORITY 3: Add Health Check & Error Handling (1 hour)

1. Create `lib/error-handler.ts` - Global error handling
2. Create `app/api/health/route.ts` - System health endpoint
3. Export error handler to all routes

## PRIORITY 4: Complete Seed Scripts (1 hour)

1. Update `scripts/seed-minerals.ts` with 15+ real minerals
2. Update `scripts/seed-sample-data.ts` with 2 years of trade data
3. Create `scripts/full-initialization.ts` master script

## PRIORITY 5: Wire Up Main Page (1 hour)

1. Complete hypothesis test button implementation in `app/page.tsx`
2. Ensure all buttons call actual endpoints
3. Add loading/error/success states
4. Test all data flows

## Testing Checklist

```bash
# 1. Test each feature endpoint
curl http://localhost:3000/api/regime-detection/[mineralId]
curl http://localhost:3000/api/criticality-score/[mineralId]
curl http://localhost:3000/api/dependency-graph/[mineralId]
# ... etc for all 20 endpoints

# 2. Test database init
curl http://localhost:3000/api/init-db

# 3. Test health check
curl http://localhost:3000/api/health

# 4. Test main page flows
# - Select mineral
# - Generate risk
# - Generate forecast
# - Run ANOVA
# - Run hypothesis test
# - Create scenario
# - Run master pipeline
```

## Environment Setup

Add to `.env.local`:
```
MONGODB_URI=your_mongodb_connection_string
```

Then run:
```bash
npm run db:seed
```

## Success Criteria

System is production-ready when:
✅ All 20 features accessible from UI
✅ All API endpoints return real data (not mocks)
✅ Database seeds on first run
✅ Health check shows all green
✅ Master pipeline completes
✅ All forms validate input
✅ Error messages display properly
✅ Loading states work correctly
