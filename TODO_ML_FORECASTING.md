# ML Forecasting Implementation Plan

## Task: Implement Machine Learning-Based Forecasting for Critical Minerals

### Features to Implement:
1. **ARIMA Model** - Auto-regressive Integrated Moving Average with parameter optimization
2. **LSTM Model** - Long Short-Term Memory neural network using TensorFlow.js
3. **Hybrid ARIMA-LSTM** - Combined model for better predictions
4. **Evaluation Metrics** - MAE, MAPE, RMSE, R² score
5. **Forecast Horizons** - Short-term (6-12 months) and medium-term (2-3 years)
6. **Cross-validation** - For model selection and validation
7. **Model Persistence** - Save/load trained models
8. **EXIM Integration** - Commodity-specific forecasting

---

## Implementation Steps

### Phase 1: Type Definitions
- [ ] Create `lib/types/forecast.ts` - ML forecast types and interfaces
- [ ] Define model configurations, evaluation metrics, forecast results

### Phase 2: Core ML Forecasting Service
- [ ] Create `lib/services/ml-forecasting.ts`
- [ ] Implement ARIMA class with auto-fitting (p, d, q optimization)
- [ ] Implement LSTM class using TensorFlow.js
- [ ] Implement Hybrid ARIMA-LSTM model
- [ ] Add cross-validation framework
- [ ] Add model persistence (save/load to MongoDB)

### Phase 3: Evaluation Metrics
- [ ] Implement MAE (Mean Absolute Error)
- [ ] Implement MAPE (Mean Absolute Percentage Error)
- [ ] Implement RMSE (Root Mean Square Error)
- [ ] Implement R² Score (Coefficient of Determination)

### Phase 4: API Routes
- [ ] Create `app/api/forecasts/ml/route.ts` - Main ML forecast endpoint
- [ ] Create `app/api/forecasts/ml/[mineralId]/batch/route.ts` - Batch forecasting
- [ ] Create `app/api/forecasts/ml/[mineralId]/evaluate/route.ts` - Model evaluation
- [ ] Create `app/api/forecasts/ml/[mineralId]/models/route.ts` - Model management

### Phase 5: UI Components
- [ ] Create `components/ml-forecast-chart.tsx` - Enhanced forecast visualization
- [ ] Create `components/forecast-metrics.tsx` - Display evaluation metrics
- [ ] Create `components/model-selector.tsx` - Model selection UI
- [ ] Update `app/page.tsx` - Integrate ML forecasting tab

### Phase 6: EXIM Integration
- [ ] Update `lib/services/exim-analysis.ts` - Add commodity-specific forecasting
- [ ] Integrate ML forecasting with trade pattern analysis
- [ ] Add forecast comparison with historical patterns

---

## File Structure to Create:
```
lib/types/
  └── forecast.ts                    # ML forecast types

lib/services/
  └── ml-forecasting.ts              # Core ML forecasting service

app/api/forecasts/ml/
  ├── route.ts                       # Main ML forecast endpoint
  ├── [mineralId]/
  │   ├── batch/route.ts             # Batch forecasting
  │   ├── evaluate/route.ts          # Model evaluation
  │   └── models/route.ts            # Model management

components/
  ├── ml-forecast-chart.tsx          # Forecast visualization
  ├── forecast-metrics.tsx           # Metrics display
  └── model-selector.tsx             # Model selection
```

## Dependencies Required:
- `@tensorflow/tfjs` - For LSTM model
- Additional math utilities (can use existing libraries)

---

## Success Criteria:
1. ✅ ARIMA, LSTM, and Hybrid models implemented
2. ✅ Short-term (6-12 months) and medium-term (2-3 years) forecasts generated
3. ✅ Evaluation metrics (MAE, MAPE, RMSE, R²) calculated
4. ✅ Cross-validation for model selection
5. ✅ Model persistence working
6. ✅ Integration with EXIM analysis
7. ✅ No mock functionality - all real implementations

