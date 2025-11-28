# API Log Analysis Tool - Rival.io Internship Assignment

A comprehensive, production-ready JavaScript solution for analyzing and optimizing API usage patterns. Built for Rival.io's serverless platform.

## 📋 Project Overview

This tool processes API call logs and generates comprehensive analytics including:
- **Core Analytics**: Request statistics, performance metrics, error rates
- **Performance Issues**: Detection of slow endpoints and high error rates
- **Actionable Recommendations**: Caching opportunities, scaling alerts, optimization suggestions
- **Advanced Features**: Cost estimation, anomaly detection, rate limit analysis, caching opportunity analysis

## 🚀 Quick Start

### Prerequisites
- Node.js 14.0 or higher
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd rival-internship-assignment

# Install dependencies
npm install
```

### Basic Usage

```javascript
const analyzeApiLogs = require('./main');

const logs = [
  {
    "timestamp": "2025-01-15T10:30:00Z",
    "endpoint": "/api/users",
    "method": "GET",
    "response_time_ms": 245,
    "status_code": 200,
    "user_id": "user_123",
    "request_size_bytes": 512,
    "response_size_bytes": 2048
  }
  // ... more logs
];

// Basic analysis
const result = analyzeApiLogs(logs);
console.log(JSON.stringify(result, null, 2));

// With advanced features
const advancedResult = analyzeApiLogs(logs, {
  includeCostAnalysis: true,
  includeAnomalyDetection: true,
  includeRateLimitAnalysis: true,
  includeCachingAnalysis: true
});
```

## 📊 Output Structure

### Summary Statistics
```javascript
{
  "summary": {
    "total_requests": 1000,
    "time_range": {
      "start": "2025-01-15T10:00:00Z",
      "end": "2025-01-15T11:00:00Z"
    },
    "avg_response_time_ms": 189.5,
    "error_rate_percentage": 2.3
  }
}
```

### Endpoint Statistics
```javascript
{
  "endpoint_stats": [
    {
      "endpoint": "/api/users",
      "request_count": 450,
      "avg_response_time_ms": 210,
      "slowest_request_ms": 890,
      "fastest_request_ms": 45,
      "error_count": 5,
      "most_common_status": 200
    }
  ]
}
```

### Performance Issues
- Slow endpoints (response time thresholds: 500ms, 1s, 2s)
- High error rates (thresholds: 5%, 10%, 15%)

### Recommendations
Automatically generated based on:
- Caching opportunities for high-frequency GET endpoints
- Performance bottlenecks requiring investigation
- Error rate alerts and scaling considerations

## 🛠️ Advanced Features

### 1. Cost Estimation Engine
Calculates serverless compute costs based on:
- Per-request costs: $0.0001
- Execution time costs: $0.000002/ms
- Memory costs: varies by response size

```javascript
analyzeApiLogs(logs, { includeCostAnalysis: true })
```

### 2. Anomaly Detection
Identifies unusual patterns:
- Request spikes (>3× average rate)
- Response time degradation (>2× normal)
- Error clusters (>10 errors in 5-minute window)
- Unusual user behavior (single user >50% of requests)

```javascript
analyzeApiLogs(logs, { includeAnomalyDetection: true })
```

### 3. Rate Limiting Analysis
Detects violations of configured rate limits:
- Per-user limits (requests/minute, requests/hour)
- Per-endpoint limits (requests/minute, requests/hour)

```javascript
analyzeApiLogs(logs, {
  includeRateLimitAnalysis: true,
  rateLimitConfig: {
    PER_USER: { REQUESTS_PER_MINUTE: 100, REQUESTS_PER_HOUR: 1000 },
    PER_ENDPOINT: { REQUESTS_PER_MINUTE: 500, REQUESTS_PER_HOUR: 5000 }
  }
})
```

### 4. Caching Opportunity Analysis
Identifies endpoints that would benefit from caching:
- High request frequency (>100 requests)
- Majority GET requests (>80%)
- Low error rate (<2%)
- Estimated cost savings and TTL recommendations

```javascript
analyzeApiLogs(logs, { includeCachingAnalysis: true })
```

## 🧪 Testing

### Run All Tests
```bash
npm test
```

### Run Tests with Coverage
```bash
npm test -- --coverage
```

### Performance Testing
```bash
npm run test:performance
```

This validates that 10,000+ logs are processed in under 2 seconds.

### Run Linter
```bash
npm run lint
```

### Test Data

Sample datasets are available in `tests/test_data/`:
- `sample_small.json`: 10 logs (manual)
- `sample_medium.json`: 1,000 logs (generated)
- `sample_large.json`: 10,000 logs (generated)

Generate large datasets:
```bash
node tests/test_data/generate_medium.js
node tests/test_data/generate_large.js
```

## 📁 Project Structure

```
rival-internship-assignment/
├── main.js                      # Core analysis function
├── config.js                    # Configuration constants
├── utils.js                     # Utility functions
├── package.json                 # Dependencies
├── README.md                    # This file
├── DESIGN.md                    # Design decisions & approach
├── tests/
│   ├── test_function.js         # Unit & integration tests
│   ├── test_performance.js      # Performance tests
│   └── test_data/
│       ├── sample_small.json    # 10 sample logs
│       ├── sample_medium.json   # 1,000 sample logs
│       ├── sample_large.json    # 10,000 sample logs
│       ├── generate_medium.js   # Generator for medium dataset
│       └── generate_large.js    # Generator for large dataset
└── .gitignore
```

## 🔍 Input Validation

The function validates all input:
- Array format verification
- Required field checking
- Type validation (response_time_ms, status_code, etc.)
- Range validation (no negative values)
- Timestamp format validation (ISO 8601)

Invalid entries are detected and excluded from analysis with warnings.

## ⚡ Performance & Complexity

### Time Complexity Analysis
- **Sorting/Grouping**: O(n log n) due to sorting for hourly distribution
- **Per-endpoint calculations**: O(n × m) where n = logs, m = unique endpoints
- **Anomaly detection**: O(n log n) for timestamp-based bucketing
- **Overall**: O(n log n) in worst case

### Space Complexity
- O(n) for storing input logs
- O(m) for endpoint statistics where m = unique endpoints
- O(u) for unique users where u ≤ n
- **Overall**: O(n + m + u) ≈ O(n)

### Performance Benchmarks
- **1,000 logs**: ~20-50ms
- **5,000 logs**: ~80-150ms
- **10,000 logs**: ~150-250ms
- **50,000 logs**: ~600-900ms

All processing completes well under the 2-second target.

## 🛡️ Error Handling

The function handles edge cases gracefully:

```javascript
// Empty array
analyzeApiLogs([])  // Returns valid empty result

// Single entry
analyzeApiLogs([oneEntry])  // Processes successfully

// Malformed data
analyzeApiLogs([validLog, invalidLog])  // Processes valid logs only

// All invalid entries
analyzeApiLogs([invalidLog1, invalidLog2])  // Throws descriptive error
```

## 📝 Configuration

Modify thresholds in `config.js`:

```javascript
CONFIG.RESPONSE_TIME_THRESHOLDS = {
  MEDIUM: 500,    // 500ms
  HIGH: 1000,     // 1 second
  CRITICAL: 2000  // 2 seconds
};

CONFIG.COST = {
  PER_REQUEST: 0.0001,
  PER_MILLISECOND: 0.000002
};

CONFIG.ANOMALY = {
  REQUEST_SPIKE_MULTIPLIER: 3,
  ERROR_CLUSTER_THRESHOLD: 10
};
```

## 🔄 Example Workflow

```javascript
const analyzeApiLogs = require('./main');
const fs = require('fs');

// 1. Load logs
const logs = JSON.parse(fs.readFileSync('logs.json', 'utf8'));

// 2. Run analysis
const report = analyzeApiLogs(logs, {
  includeCostAnalysis: true,
  includeAnomalyDetection: true,
  includeCachingAnalysis: true
});

// 3. Process results
console.log(`Total Requests: ${report.summary.total_requests}`);
console.log(`Avg Response Time: ${report.summary.avg_response_time_ms}ms`);
console.log(`Error Rate: ${report.summary.error_rate_percentage}%`);
console.log(`Total Cost: $${report.cost_analysis.total_cost_usd}`);

// 4. Review recommendations
report.recommendations.forEach(rec => {
  console.log(`- ${rec}`);
});

// 5. Check anomalies
report.anomalies?.forEach(anomaly => {
  console.log(`⚠️ ${anomaly.type}: ${anomaly.severity}`);
});

// 6. Export results
fs.writeFileSync('analysis_report.json', JSON.stringify(report, null, 2));
```

## 🚨 Common Issues & Solutions

**Issue**: "No valid log entries found"
- **Solution**: Check that your logs include all required fields: timestamp, endpoint, method, response_time_ms, status_code, user_id, request_size_bytes, response_size_bytes

**Issue**: Timestamps appear invalid
- **Solution**: Ensure timestamps are in ISO 8601 format (e.g., "2025-01-15T10:30:00Z")

**Issue**: Performance is slow
- **Solution**: Check for negative/invalid values in response_time_ms or other numeric fields. Consider splitting very large datasets.

## 📈 Scaling Considerations

For handling 1M+ logs:
1. **Streaming**: Process logs in chunks rather than loading all at once
2. **Parallel Processing**: Distribute endpoint analysis across multiple processes
3. **Data Aggregation**: Pre-aggregate hourly/daily metrics before detailed analysis
4. **Caching**: Cache computed statistics for frequently accessed endpoints
5. **Sampling**: For real-time monitoring, use statistical sampling on smaller subsets

See `DESIGN.md` for detailed scaling strategies.

## 📜 License

MIT

## 👥 Support

For questions about this assignment, please refer to `DESIGN.md` or contact the Rival.io team.

---

**Built with ❤️ for Rival.io**
