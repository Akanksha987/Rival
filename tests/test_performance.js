/**
 * Performance test for the API log analysis function
 * Verifies that 10,000+ logs can be processed in under 2 seconds
 */

const fs = require('fs');
const path = require('path');
const analyzeApiLogs = require('../main');

// Generate large test dataset in memory
function generateLargeLogs(count = 10000) {
  const endpoints = [
    '/api/users', '/api/payments', '/api/reports', '/api/search',
    '/api/products', '/api/orders', '/api/auth', '/api/analytics'
  ];
  const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
  const statusCodes = [200, 201, 204, 400, 401, 403, 404, 500, 502, 503];

  const logs = [];
  const baseTime = new Date('2025-01-15T00:00:00Z').getTime();

  for (let i = 0; i < count; i++) {
    const endpoint = endpoints[Math.floor(Math.random() * endpoints.length)];
    const method = methods[Math.floor(Math.random() * methods.length)];
    const isSuccess = Math.random() < 0.92;
    const statusCode = isSuccess ? 200 : statusCodes[Math.floor(Math.random() * statusCodes.length)];

    logs.push({
      timestamp: new Date(baseTime + (i * 300)).toISOString(),
      endpoint,
      method,
      response_time_ms: Math.floor(Math.random() * 2500),
      status_code: statusCode,
      user_id: `user_${String(Math.floor(Math.random() * 500) + 1).padStart(4, '0')}`,
      request_size_bytes: Math.floor(Math.random() * 4096),
      response_size_bytes: Math.floor(Math.random() * 15360)
    });
  }

  return logs;
}

function runPerformanceTest() {
  console.log('🚀 Starting performance tests...\n');

  const testCases = [
    { count: 1000, name: '1,000 logs' },
    { count: 5000, name: '5,000 logs' },
    { count: 10000, name: '10,000 logs' },
    { count: 50000, name: '50,000 logs' }
  ];

  testCases.forEach(testCase => {
    console.log(`Testing with ${testCase.name}...`);
    const logs = generateLargeLogs(testCase.count);

    const startTime = Date.now();
    const result = analyzeApiLogs(logs, {
      includeCostAnalysis: true,
      includeAnomalyDetection: true,
      includeRateLimitAnalysis: true,
      includeCachingAnalysis: true
    });
    const endTime = Date.now();
    const duration = endTime - startTime;

    const passed = duration < 2000;
    const status = passed ? '✅ PASS' : '❌ FAIL';

    console.log(`  ${status} - Processed in ${duration}ms`);
    console.log(`  Summary: ${result.summary.total_requests} requests analyzed`);
    console.log(`  Endpoints: ${result.endpoint_stats.length}`);
    console.log(`  Performance Issues: ${result.performance_issues.length}`);
    console.log();
  });

  console.log('✅ Performance tests completed!');
}

// Run the tests
runPerformanceTest();
