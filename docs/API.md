# API Documentation

## Authentication

All endpoints require authentication in production. Use JWT tokens or API keys.

```http
Authorization: Bearer <token>
```

## Minerals Endpoints

### Get All Minerals

```http
GET /api/minerals
```

**Query Parameters:**
- `category` (optional): Filter by category (rare_earth, base_metal, etc.)
- `search` (optional): Full-text search query

**Response:**

```json
{
  "minerals": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Lithium",
      "symbol": "Li",
      "category": "energy_transition",
      "criticality_score": 95,
      "applications": ["EV Batteries", "Energy Storage"],
      "hs_codes": [
        {
          "code": "283691",
          "description": "Lithium carbonates",
          "form": "compound"
        }
      ]
    }
  ]
}
```

### Get Mineral by ID

```http
GET /api/minerals/:id
```

**Response:** Single mineral object

### Create Mineral

```http
POST /api/minerals
```

**Request Body:**

```json
{
  "name": "Germanium",
  "symbol": "Ge",
  "category": "industrial",
  "criticality_score": 85,
  "applications": ["Semiconductors", "Fiber Optics"],
  "value_chain_stage": ["Ore", "Metal"],
  "hs_codes": [
    {
      "code": "811220",
      "chapter": "81",
      "description": "Germanium unwrought",
      "form": "refined",
      "valid_from": "2024-01-01"
    }
  ]
}
```

## Risk Analysis Endpoints

### Get Latest Risk

```http
GET /api/risk/:mineralId
```

**Response:**

```json
{
  "risk": {
    "mineral_id": "507f1f77bcf86cd799439011",
    "date": "2024-01-15T00:00:00Z",
    "import_dependency_ratio": 87.5,
    "supplier_concentration_hhi": 3200,
    "price_volatility_index": 24.3,
    "supply_shock_sensitivity": 0.72,
    "top_suppliers": [
      {
        "country": "China",
        "share_percentage": 45.2
      }
    ],
    "risk_level": "critical"
  }
}
```

### Generate Risk Analysis

```http
POST /api/risk/:mineralId
```

**Request Body:**

```json
{
  "date": "2024-01-15"
}
```

## Forecasting Endpoints

### Get Forecast History

```http
GET /api/forecasts/:mineralId?limit=10
```

### Generate Forecast

```http
POST /api/forecasts/:mineralId
```

**Request Body:**

```json
{
  "targetDate": "2024-06-01",
  "modelType": "hybrid"
}
```

**Model Types:**
- `arima`: Classical statistical model
- `lstm`: Deep learning model
- `hybrid`: Ensemble model (recommended)

## Scenario Endpoints

### Get Scenarios

```http
GET /api/scenarios?mineralId=507f1f77bcf86cd799439011
```

### Create Scenario

```http
POST /api/scenarios
```

**Request Body:**

```json
{
  "name": "China Supply Disruption",
  "description": "30% reduction in Chinese lithium exports",
  "createdBy": "Policy Analyst",
  "mineralId": "507f1f77bcf86cd799439011",
  "baseForecastId": "507f1f77bcf86cd799439022",
  "assumptions": [
    {
      "type": "supply_shock",
      "parameter": "import_reduction",
      "value": 30,
      "target_country": "China"
    }
  ]
}
```

## Data Ingestion Endpoints

### Ingest Trade Data

```http
POST /api/ingest
```

**Request Body:**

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
      "date": "2024-01-15"
    }
  ]
}
```

**Response:**

```json
{
  "inserted": 95,
  "failed": 5,
  "errors": [
    {
      "record": {...},
      "reason": "Invalid HS code format"
    }
  ]
}
```

### Get Ingestion Stats

```http
GET /api/ingest?startDate=2024-01-01&endDate=2024-01-31
```

## Error Responses

All endpoints return standard error format:

```json
{
  "error": "Failed to fetch minerals",
  "code": "MINERAL_FETCH_ERROR",
  "details": "MongoDB connection timeout"
}
```

**HTTP Status Codes:**
- `200`: Success
- `201`: Created
- `400`: Bad Request
- `404`: Not Found
- `500`: Internal Server Error
