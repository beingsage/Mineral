# Ministry-Grade Advanced Features

This document describes the 3 ultra-advanced features designed specifically for government ministries and policymakers.

## Feature 1: Geopolitical Risk Cascade Engine

### Purpose
Analyzes how geopolitical events (sanctions, conflicts, policy changes) cascade through mineral supply chains, showing both direct and indirect impacts.

### Key Capabilities
- **Event Simulation**: Model geopolitical triggers with severity levels (0-100)
- **Cascade Analysis**: Tracks how disruptions propagate through the supply chain
- **Multi-Level Impact**: Direct (Level 0) and indirect (Level 1+) effects
- **Economic Impact Assessment**: Estimates total economic loss from cascading failures
- **Policy Recommendations**: Auto-generated mitigation strategies

### How to Use

1. Go to **Ministry Tab** → **Geopolitical Risk Cascade Engine**
2. Select a critical mineral and enter geopolitical scenario details:
   - **Trigger Country**: Which country is affected
   - **Event Type**: sanctions, conflict, policy_change, natural_disaster, supply_disruption
   - **Severity**: 0-100 scale
   - **Affected Minerals**: Which minerals are directly impacted

3. System analyzes:
   - Direct supply impacts
   - Downstream mineral dependencies
   - Affected industries and applications
   - Buffer capacity (months of supply available)
   - Vulnerability scores for each node

4. Review cascade nodes showing:
   - **Impact Type**: price, supply, demand, logistics
   - **Affected Industries**: EV, batteries, aerospace, renewable energy, etc.
   - **Mitigation Options**: Concrete actions to reduce vulnerability

### Example Scenario
Trigger: Lithium sanctions from major supplier (China)
- Severity: 75
- Direct Impact: 60% supply loss
- Cascade: Lithium → battery manufacturing → EV production
- Economic Loss: Estimated $2.5B
- Recommendations: Diversify suppliers, increase reserves, accelerate domestic mining

### API Endpoint
```bash
POST /api/advanced/geopolitical-cascade
{
  "trigger_country": "China",
  "event_type": "sanctions",
  "severity": 75,
  "affected_minerals": ["lithium", "cobalt", "rare_earth"]
}
```

---

## Feature 2: Strategic Reserve Optimization System

### Purpose
Determines optimal strategic mineral reserves using multi-scenario optimization, balancing costs against supply disruption risks.

### Key Capabilities
- **Reserve Level Optimization**: Calculates ideal reserve months (3-18 months)
- **Scenario Analysis**: Tests Low Risk, Medium Risk, High Risk, Critical Risk scenarios
- **Cost-Benefit Analysis**: 
  - Maintenance costs
  - Opportunity costs
  - Value at risk
  - Insurance-equivalent value
- **Rebalancing Recommendations**: Timeline and target quantities
- **Dynamic Adjustments**: Based on current volatility and geopolitical risk

### Reserve Optimization Formula
```
Optimal Months = f(Volatility, Geopolitical Risk, Supply Concentration)
- Low Volatility (<0.3): 3 months
- Medium Volatility (0.3-0.5): 6 months  
- High Volatility (0.5-0.7): 12 months
- Critical Volatility (>0.7): 18 months
```

### Scenarios Included

1. **Low Risk Scenario**
   - Geopolitical Risk: 20/100
   - Disruption Duration: 1 month
   - Required Reserve: 3 months
   - Confidence: 95%

2. **Medium Risk Scenario**
   - Geopolitical Risk: 50/100
   - Disruption Duration: 3 months
   - Required Reserve: 6 months
   - Confidence: 85%

3. **High Risk Scenario**
   - Geopolitical Risk: 75/100
   - Disruption Duration: 6 months
   - Required Reserve: 12 months
   - Confidence: 70%

4. **Critical Risk Scenario**
   - Geopolitical Risk: 95/100
   - Disruption Duration: 12 months
   - Required Reserve: 18 months
   - Confidence: 50%

### How to Use

1. Go to **Ministry Tab** → **Strategic Reserve Optimizer**
2. System automatically analyzes current mineral reserves
3. Review optimization results:
   - **Current Reserve**: Actual months held in inventory
   - **Optimal Reserve**: Recommended level
   - **Utilization Rate**: How efficiently reserves are being used
   - **Rebalancing Recommendation**: Priority level and timeline

4. Cost-benefit summary shows:
   - Annual maintenance costs
   - Opportunity cost of capital tied up
   - Insurance-equivalent value of protection
   - ROI calculation

### API Endpoint
```bash
GET /api/advanced/strategic-reserves/[mineralId]
```

Response includes optimization with all scenarios and cost analysis.

---

## Feature 3: Supply Chain Resilience Dashboard

### Purpose
Comprehensive assessment of supply chain vulnerability with bottleneck identification and policy recommendations.

### Key Capabilities
- **Resilience Scoring (0-100)**: Overall supply chain health metric
- **5-Component Analysis**:
  1. Supplier Diversity (0-100)
  2. Geographic Concentration (0-100, inverse)
  3. Processing Capacity (0-100)
  4. Transportation Redundancy (0-100)
  5. Emergency Buffer (0-100)

- **Bottleneck Identification**: Finds critical nodes in supply chain
- **Vulnerability Classification**: Critical, High, Medium, Low
- **Stress Testing**: Simulates 4 disruption scenarios
- **Auto-Generated Policies**: Specific recommendations with timelines

### Resilience Components Explained

#### 1. Supplier Diversity Score
- Measures how many countries supply the mineral
- Uses Herfindahl Index (HHI) to account for concentration
- Higher diversity = better resilience

#### 2. Geographic Concentration
- Percentage of supply from top countries
- If >50% from single country = high vulnerability
- Optimal: <30% from any single country

#### 3. Processing Capacity
- Number of refineries/processors worldwide
- Utilization rates of processing facilities
- Low utilization = capacity headroom
- Single processor = critical vulnerability

#### 4. Transportation Redundancy
- Number of shipping routes
- Alternative ports and logistics options
- Transportation node diversity

#### 5. Emergency Buffer
- Strategic reserves (months of supply)
- Private sector stockpiles
- Buffer months: 0-3 (Low) → 12+ (Excellent)

### Stress Test Scenarios

1. **Single Supplier Disruption**
   - Scenario: Major supplier embargo (3 months)
   - Supply Loss: 35%
   - Price Spike: 40%
   - Demand Shortfall: 15%
   - System Failure Probability: 25%

2. **Transportation Crisis**
   - Scenario: Port closures and shipping delays (2 months)
   - Supply Loss: 20%
   - Price Spike: 30%
   - Demand Shortfall: 10%
   - System Failure Probability: 15%

3. **Processing Bottleneck**
   - Scenario: Major processor facility outage (6 months)
   - Supply Loss: 45%
   - Price Spike: 60%
   - Demand Shortfall: 30%
   - System Failure Probability: 40%

4. **Geopolitical Crisis**
   - Scenario: Multi-country sanctions (12 months)
   - Supply Loss: 60%
   - Price Spike: 100%
   - Demand Shortfall: 50%
   - System Failure Probability: 70%

### How to Use

1. Go to **Ministry Tab** → **Supply Chain Resilience Dashboard**
2. Review overall resilience score (0-100)
   - 0-25: Critical - Immediate intervention needed
   - 25-50: Weak - Significant improvements required
   - 50-75: Moderate - Improvements recommended
   - 75-100: Strong - Healthy supply chain resilience

3. Examine each component:
   - Green bars (>70): No action needed
   - Yellow bars (40-70): Monitor and plan improvements
   - Red bars (<40): Priority for intervention

4. Critical Vulnerabilities section lists:
   - Location of vulnerability
   - Severity level
   - Impact if node fails
   - Recovery time estimate
   - Mitigation options

5. Auto-generated policies prioritized by impact:
   - Timeline for implementation (6-36 months)
   - Estimated cost
   - Expected resilience improvement %
   - Priority score (1-10)

### Example Policy Recommendations

**High Priority Policies:**
1. Diversify supplier base to reduce concentration risk
   - Cost: $50M | Resilience Improvement: +25% | Timeline: 12-18 months

2. Increase strategic reserves from 3 to 9 months
   - Cost: $75M | Resilience Improvement: +35% | Timeline: 6-12 months

3. Develop domestic processing capacity
   - Cost: $200M | Resilience Improvement: +30% | Timeline: 24-36 months

### API Endpoint
```bash
GET /api/advanced/supply-chain-resilience/[mineralId]
```

Returns complete resilience assessment with all components and recommendations.

---

## Integration with Other System Features

All 3 features integrate with:

- **Pipeline Orchestrator**: Automatically runs cascade analysis on mineral changes
- **Alert System**: Triggers alerts if cascade risk or resilience score crosses thresholds
- **Institutional Memory**: Stores all analysis results for historical comparison
- **Scenario Engine**: Results feed into policy simulation
- **Reporting System**: Exportable reports for government briefings

---

## Ministry Dashboard Features

The **Ministry Tab** provides unified access to all 3 advanced features plus:

- **System Health Monitor**: Real-time status of all data pipelines
- **Institutional Memory**: Query historical decisions and analysis trends
- **Export Capabilities**: JSON, CSV, PDF reports for official briefings

---

## Data Requirements

For optimal analysis, system needs:
- 24+ months of trade data
- Supplier country information
- Processing facility locations
- Strategic reserve quantities
- Geopolitical risk indicators

---

## Performance Metrics

- **Cascade Analysis**: ~2-5 seconds per mineral
- **Reserve Optimization**: ~1-3 seconds per mineral
- **Resilience Assessment**: ~3-8 seconds per mineral
- **Batch Processing**: All 20+ minerals in <5 minutes

---
