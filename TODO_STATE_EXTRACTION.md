# State-Level Mineral Extraction Mapping - Implementation TODO

## Phase 1: Service Layer
- [ ] Create `lib/services/state-extraction.ts` with StateExtractionService class
  - [ ] Method: `analyzeStateExtraction()` - Main analysis method
  - [ ] Method: `fetchGSTDataByState()` - Fetch GST data by state and HSN
  - [ ] Method: `fetchIBMProductionData()` - Get IBM production data
  - [ ] Method: `fetchGSIGeologicalData()` - Get GSI resource data
  - [ ] Method: `calculateCorrelations()` - Calculate GST-production correlations
  - [ ] Method: `identifyValueChainFlows()` - Map inter-state flows

## Phase 2: API Endpoint
- [ ] Create `app/api/state-extraction/route.ts`
  - [ ] POST endpoint for running analysis
  - [ ] GET endpoint for retrieving results

## Phase 3: Database Updates
- [ ] Update `lib/db-bootstrap.ts`
  - [ ] Add indexes for `gst_mineral_data` collection
  - [ ] Add indexes for `ibm_production_data` collection
  - [ ] Add indexes for `gsi_geological_data` collection
  - [ ] Add indexes for `state_extraction_analysis` collection

## Phase 4: Data Seeding
- [ ] Create `scripts/seed-state-extraction-data.ts`
  - [ ] Sample mineral-producing states data
  - [ ] Sample GST mineral data for key states
  - [ ] Sample IBM production data
  - [ ] Sample GSI geological data

## Phase 5: UI Component (Optional)
- [ ] Create `components/state-extraction-map.tsx`
  - [ ] State map visualization
  - [ ] Production data display
  - [ ] GST correlation indicators

## Status: Not Started

