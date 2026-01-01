// ML Forecasting Types for Critical Mineral Import/Export Forecasting

import { ObjectId } from "mongodb"

// ============================================================================
// Model Configuration Types
// ============================================================================

export type ForecastModelType = "arima" | "lstm" | "hybrid" | "ensemble"

export interface ARIMAConfig {
  p: number // AR order
  d: number // Differencing order
  q: number // MA order
  seasonal?: {
    P: number
    D: number
    Q: number
    m: number // Seasonal period
  }
}

export interface LSTMConfig {
  units: number // Number of LSTM units
  layers: number // Number of LSTM layers
  dropoutRate: number // Dropout for regularization
  learningRate: number
  epochs: number
  batchSize: number
  sequenceLength: number // Input sequence length
  earlyStoppingPatience: number
}

export interface HybridConfig {
  arimaConfig: ARIMAConfig
  lstmConfig: LSTMConfig
  ensembleWeights: {
    arima: number
    lstm: number
  }
}

export interface ModelConfig {
  modelType: ForecastModelType
  targetVariable: "import_value" | "import_volume" | "export_value" | "export_volume"
  forecastHorizon: "short_term" | "medium_term" | "long_term"
  arima?: ARIMAConfig
  lstm?: LSTMConfig
  hybrid?: HybridConfig
  confidenceLevel: number // 0.95 for 95% confidence interval
}

// ============================================================================
// Evaluation Metrics Types
// ============================================================================

export interface EvaluationMetrics {
  mae: number // Mean Absolute Error
  mape: number // Mean Absolute Percentage Error (%)
  rmse: number // Root Mean Square Error
  r2: number // R² Score (Coefficient of Determination)
  smape: number // Symmetric MAPE
  mase: number // Mean Absolute Scaled Error
}

export interface CrossValidationResult {
  modelType: ForecastModelType
  folds: number
  metrics: {
    mae: { mean: number; std: number }
    mape: { mean: number; std: number }
    rmse: { mean: number; std: number }
    r2: { mean: number; std: number }
  }
  bestConfig: ModelConfig
  trainingTime: number // milliseconds
}

// ============================================================================
// Forecast Result Types
// ============================================================================

export interface ForecastPoint {
  date: Date
  predictedValue: number
  lowerBound: number
  upperBound: number
  isShortTerm: boolean
}

export interface MLForecast {
  _id?: ObjectId
  mineral_id: string
  mineral_name: string
  model_type: ForecastModelType
  target_variable: "import_value" | "import_volume" | "export_value" | "export_volume"
  forecast_horizon: "short_term" | "medium_term" | "long_term"
  
  // Historical data info
  historicalDataPoints: number
  historicalStartDate: Date
  historicalEndDate: Date
  
  // Forecast results
  forecastStartDate: Date
  forecastEndDate: Date
  forecastPoints: ForecastPoint[]
  
  // Model performance
  trainingMetrics: EvaluationMetrics
  validationMetrics: EvaluationMetrics
  
  // Model details
  modelConfig: ModelConfig
  modelVersion: string
  modelHash?: string // For caching
  
  // Metadata
  generatedAt: Date
  validUntil: Date
  createdBy: "system" | string
}

// ============================================================================
// Model Persistence Types
// ============================================================================

export interface TrainedModel {
  _id?: ObjectId
  mineral_id: string
  model_type: ForecastModelType
  target_variable: string
  config: ModelConfig
  modelData: {
    // For ARIMA: coefficients
    arimaParams?: {
      ar: number[]
      diff: number[]
      ma: number[]
      intercept: number
      residualStd: number
    }
    // For LSTM: weights (stored as base64 or reference)
    lstmWeights?: {
      layers: Array<{
        weights: number[][]
        biases: number[]
        activation: string
      }>
      scalerMin: number
      scalerMax: number
    }
    // For hybrid: combined params
    hybridParams?: {
      arimaPart: TrainedModel["modelData"]["arimaParams"]
      lstmPart: TrainedModel["modelData"]["lstmWeights"]
      weights: number[]
    }
  }
  performanceMetrics: EvaluationMetrics
  trainingDate: Date
  lastValidated: Date
  modelVersion: string
  isActive: boolean
}

// ============================================================================
// Batch Forecasting Types
// ============================================================================

export interface BatchForecastRequest {
  mineralIds: string[]
  modelType: ForecastModelType
  forecastHorizon: "short_term" | "medium_term" | "long_term"
  targetVariable: "import_value" | "import_volume"
  parallel?: boolean
}

export interface BatchForecastResult {
  totalRequested: number
  successful: number
  failed: number
  forecasts: Array<{
    mineralId: string
    success: boolean
    forecast?: MLForecast
    error?: string
  }>
  completedAt: Date
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface GenerateForecastRequest {
  mineralId: string
  targetVariable?: "import_value" | "import_volume" | "export_value" | "export_volume"
  modelType?: ForecastModelType
  forecastHorizon?: "short_term" | "medium_term" | "long_term"
  config?: Partial<ModelConfig>
}

export interface EvaluateModelRequest {
  mineralId: string
  targetVariable: "import_value" | "import_volume"
  modelType: ForecastModelType
  testSize?: number // Number of recent data points for testing
  crossValidate?: boolean
  cvFolds?: number
}

export interface ModelComparisonRequest {
  mineralId: string
  targetVariable: "import_value" | "import_volume"
  modelTypes: ForecastModelType[]
  cvFolds?: number
}

export interface ModelComparisonResult {
  mineralId: string
  targetVariable: string
  comparisonDate: Date
  results: Array<{
    modelType: ForecastModelType
    cvResult: CrossValidationResult
    recommended: boolean
  }>
  recommendedModel: ForecastModelType
  reasoning: string
}

// ============================================================================
// Time Series Data Types
// ============================================================================

export interface TimeSeriesDataPoint {
  date: Date
  value: number
  isActual: boolean
}

export interface TimeSeriesData {
  mineralId: string
  mineralName: string
  targetVariable: string
  frequency: "daily" | "weekly" | "monthly" | "quarterly" | "yearly"
  dataPoints: TimeSeriesDataPoint[]
  startDate: Date
  endDate: Date
  dataQuality: {
    missingValues: number
    outliers: number
    trendStrength: number
    seasonalityStrength: number
  }
}

// ============================================================================
// EXIM Integration Types
// ============================================================================

export interface EXIMForecastContext {
  importTrend: "increasing" | "decreasing" | "stable"
  exportTrend: "increasing" | "decreasing" | "stable"
  seasonalityIndex: number
  topTradingPartners: string[]
  dependencyRatio: number
  recentPolicyChanges: string[]
  globalMarketConditions: {
    priceTrend: "increasing" | "decreasing" | "stable"
    supplyDemandBalance: "surplus" | "balanced" | "deficit"
    geopoliticalRisk: "low" | "medium" | "high"
  }
}

export interface EXIMAdjustedForecast extends MLForecast {
  eximContext: EXIMForecastContext
  adjustments: Array<{
    factor: string
    originalValue: number
    adjustedValue: number
    adjustmentReason: string
  }>
  confidenceAdjustment: number // Additional uncertainty from EXIM factors
}

