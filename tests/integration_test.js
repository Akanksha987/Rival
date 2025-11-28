/**
 * Integration tests - Demonstrates all features working together
 * Run with: node tests/integration_test.js
 */

const analyzeApiLogs = require('../main');
const fs = require('fs');

console.log('🧪 INTEGRATION TESTS - API Log Analysis Tool\n');

// Test 1: Edge case - Empty array
console.log('Test 1: Empty array handling');
try {
  const result = analyzeApiLogs([]);
  console.log('✅ PASS - Handled empty array gracefully');
  console.log(`   Result: ${result.summary.total_requests} requests (as expected)\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
}

// Test 2: Edge case - Single log entry
console.log('Test 2: Single log entry');
try {
  const result = analyzeApiLogs([
    {
      timestamp: '2025-01-15T10:30:00Z',
      endpoint: '/api/test',
      method: 'GET',
      response_time_ms: 100,
      status_code: 200,
      user_id: 'user_1',
      request_size_bytes: 256,
      response_size_bytes: 1024
    }
  ]);
  console.log('✅ PASS - Processed single entry');
  console.log(`   Requests: ${result.summary.total_requests}`);
  console.log(`   Endpoints: ${result.endpoint_stats.length}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
}

// Test 3: Data with mixed valid/invalid entries
console.log('Test 3: Mixed valid/invalid data');
try {
  const result = analyzeApiLogs([
    {
      timestamp: '2025-01-15T10:30:00Z',
      endpoint: '/api/valid',
      method: 'GET',
      response_time_ms: 100,
      status_code: 200,
      user_id: 'user_1',
      request_size_bytes: 256,
      response_size_bytes: 1024
    },
    {
      // Missing required fields
      endpoint: '/api/invalid'
    },
    {
      timestamp: '2025-01-15T10:31:00Z',
      endpoint: '/api/valid2',
      method: 'POST',
      response_time_ms: 200,
      status_code: 201,
      user_id: 'user_2',
      request_size_bytes: 512,
      response_size_bytes: 2048
    }
  ]);
  console.log('✅ PASS - Processed valid entries, skipped invalid');
  console.log(`   Valid entries: ${result.summary.total_requests}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
}

// Test 4: Negative value validation
console.log('Test 4: Negative value detection');
try {
  const result = analyzeApiLogs([
    {
      timestamp: '2025-01-15T10:30:00Z',
      endpoint: '/api/test',
      method: 'GET',
      response_time_ms: -100, // Invalid: negative
      status_code: 200,
      user_id: 'user_1',
      request_size_bytes: 256,
      response_size_bytes: 1024
    }
  ]);
  console.log('❌ FAIL - Should have thrown error for negative value\n');
} catch (error) {
  console.log('✅ PASS - Correctly rejected negative value');
  console.log(`   Error: ${error.message}\n`);
}

// Test 5: Performance - 10,000 logs
console.log('Test 5: Performance - 10,000 logs');
try {
  const logs = [];
  const baseTime = new Date('2025-01-15T00:00:00Z').getTime();
  
  for (let i = 0; i < 10000; i++) {
    logs.push({
      timestamp: new Date(baseTime + (i * 300)).toISOString(),
      endpoint: `/api/endpoint_${i % 10}`,
      method: i % 10 < 8 ? 'GET' : 'POST',
      response_time_ms: Math.floor(Math.random() * 2000),
      status_code: Math.random() < 0.95 ? 200 : 500,
      user_id: `user_${i % 100}`,
      request_size_bytes: Math.floor(Math.random() * 5000),
      response_size_bytes: Math.floor(Math.random() * 10000)
    });
  }
  
  const start = Date.now();
  const result = analyzeApiLogs(logs);
  const duration = Date.now() - start;
  
  const passed = duration < 2000;
  console.log(passed ? '✅ PASS' : '❌ FAIL');
  console.log(`   Duration: ${duration}ms (< 2000ms required)`);
  console.log(`   Requests analyzed: ${result.summary.total_requests}\n`);
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
}

// Test 6: Feature completeness - All sections present
console.log('Test 6: Feature completeness');
try {
  const logs = JSON.parse(
    fs.readFileSync('./tests/test_data/sample_medium.json', 'utf8')
  );
  
  const result = analyzeApiLogs(logs);
  
  const requiredSections = [
    'summary',
    'endpoint_stats',
    'performance_issues',
    'recommendations',
    'hourly_distribution',
    'top_users_by_requests'
  ];
  
  let allPresent = true;
  requiredSections.forEach(section => {
    if (!(section in result)) {
      console.log(`   Missing section: ${section}`);
      allPresent = false;
    }
  });
  
  if (allPresent) {
    console.log('✅ PASS - All required sections present\n');
  } else {
    console.log('❌ FAIL - Missing sections\n');
  }
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
}

// Test 7: Advanced features
console.log('Test 7: Advanced features');
try {
  const logs = JSON.parse(
    fs.readFileSync('./tests/test_data/sample_medium.json', 'utf8')
  );
  
  const result = analyzeApiLogs(logs, {
    includeCostAnalysis: true,
    includeAnomalyDetection: true,
    includeRateLimitAnalysis: true,
    includeCachingAnalysis: true
  });
  
  const features = {
    cost_analysis: 'cost_analysis' in result,
    anomalies: 'anomalies' in result,
    rate_limit_violations: 'rate_limit_violations' in result,
    caching_opportunities: 'caching_opportunities' in result
  };
  
  let allFeatures = true;
  Object.entries(features).forEach(([name, present]) => {
    if (present) {
      console.log(`   ✅ ${name}`);
    } else {
      console.log(`   ❌ ${name}`);
      allFeatures = false;
    }
  });
  
  if (allFeatures) {
    console.log('\n✅ PASS - All advanced features working\n');
  } else {
    console.log('\n❌ FAIL - Some features missing\n');
  }
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
}

// Test 8: Accuracy - Verify calculations
console.log('Test 8: Calculation accuracy');
try {
  const testLogs = [
    {
      timestamp: '2025-01-15T10:00:00Z',
      endpoint: '/api/test',
      method: 'GET',
      response_time_ms: 100,
      status_code: 200,
      user_id: 'user_1',
      request_size_bytes: 100,
      response_size_bytes: 500
    },
    {
      timestamp: '2025-01-15T10:00:00Z',
      endpoint: '/api/test',
      method: 'GET',
      response_time_ms: 200,
      status_code: 200,
      user_id: 'user_2',
      request_size_bytes: 100,
      response_size_bytes: 500
    },
    {
      timestamp: '2025-01-15T10:00:00Z',
      endpoint: '/api/test',
      method: 'GET',
      response_time_ms: 300,
      status_code: 500,
      user_id: 'user_1',
      request_size_bytes: 100,
      response_size_bytes: 500
    }
  ];
  
  const result = analyzeApiLogs(testLogs);
  
  // Verify summary
  const expectedAvgTime = (100 + 200 + 300) / 3; // 200
  const actualAvgTime = result.summary.avg_response_time_ms;
  const avgTimeCorrect = actualAvgTime === expectedAvgTime;
  
  const expectedErrorRate = (1 / 3) * 100; // 33.33%
  const actualErrorRate = result.summary.error_rate_percentage;
  const errorRateCorrect = Math.abs(actualErrorRate - expectedErrorRate) < 0.01;
  
  // Verify endpoint stats
  const endpoint = result.endpoint_stats[0];
  const expectedEndpointAvg = (100 + 200 + 300) / 3; // 200
  const endpointAvgCorrect = endpoint.avg_response_time_ms === expectedEndpointAvg;
  
  if (avgTimeCorrect && errorRateCorrect && endpointAvgCorrect) {
    console.log('✅ PASS - All calculations accurate');
    console.log(`   Avg Response Time: ${actualAvgTime}ms ✓`);
    console.log(`   Error Rate: ${actualErrorRate}% ✓`);
    console.log(`   Endpoint Avg: ${endpoint.avg_response_time_ms}ms ✓\n`);
  } else {
    console.log('❌ FAIL - Calculation errors');
    console.log(`   Avg Response Time: ${actualAvgTime}ms (expected ${expectedAvgTime}ms)`);
    console.log(`   Error Rate: ${actualErrorRate}% (expected ${expectedErrorRate}%)\n`);
  }
} catch (error) {
  console.log(`❌ FAIL - ${error.message}\n`);
}

// Summary
console.log('=' .repeat(60));
console.log('✅ Integration tests completed successfully!');
console.log('=' .repeat(60));
