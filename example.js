/**
 * Example usage of the API Log Analysis Tool
 * This file demonstrates how to use the analyzeApiLogs function
 */

const analyzeApiLogs = require('./main');
const fs = require('fs');

// Example 1: Basic usage with small sample data
console.log('='.repeat(60));
console.log('EXAMPLE 1: Basic Usage with Sample Data');
console.log('='.repeat(60));

const sampleLogs = [
  {
    "timestamp": "2025-01-15T10:30:00Z",
    "endpoint": "/api/users",
    "method": "GET",
    "response_time_ms": 125,
    "status_code": 200,
    "user_id": "user_001",
    "request_size_bytes": 256,
    "response_size_bytes": 1024
  },
  {
    "timestamp": "2025-01-15T10:31:00Z",
    "endpoint": "/api/users",
    "method": "GET",
    "response_time_ms": 145,
    "status_code": 200,
    "user_id": "user_002",
    "request_size_bytes": 256,
    "response_size_bytes": 1024
  },
  {
    "timestamp": "2025-01-15T10:32:00Z",
    "endpoint": "/api/payments",
    "method": "POST",
    "response_time_ms": 1450,
    "status_code": 500,
    "user_id": "user_001",
    "request_size_bytes": 512,
    "response_size_bytes": 256
  }
];

try {
  const basicAnalysis = analyzeApiLogs(sampleLogs);
  
  console.log('\n📊 SUMMARY STATISTICS');
  console.log(`Total Requests: ${basicAnalysis.summary.total_requests}`);
  console.log(`Time Range: ${basicAnalysis.summary.time_range.start} to ${basicAnalysis.summary.time_range.end}`);
  console.log(`Average Response Time: ${basicAnalysis.summary.avg_response_time_ms}ms`);
  console.log(`Error Rate: ${basicAnalysis.summary.error_rate_percentage}%`);
  
  console.log('\n🔍 ENDPOINT STATISTICS');
  basicAnalysis.endpoint_stats.forEach(endpoint => {
    console.log(`\n  ${endpoint.endpoint}:`);
    console.log(`    Requests: ${endpoint.request_count}`);
    console.log(`    Avg Response Time: ${endpoint.avg_response_time_ms}ms`);
    console.log(`    Errors: ${endpoint.error_count}`);
    console.log(`    Most Common Status: ${endpoint.most_common_status}`);
  });
  
  console.log('\n⚠️  PERFORMANCE ISSUES');
  if (basicAnalysis.performance_issues.length === 0) {
    console.log('  None detected');
  } else {
    basicAnalysis.performance_issues.forEach(issue => {
      console.log(`  - ${issue.type}: ${issue.endpoint} (${issue.severity})`);
    });
  }
  
  console.log('\n💡 RECOMMENDATIONS');
  basicAnalysis.recommendations.forEach((rec, i) => {
    console.log(`  ${i + 1}. ${rec}`);
  });
  
} catch (error) {
  console.error('Error:', error.message);
}

// Example 2: Advanced features - Load and analyze medium dataset
console.log('\n\n' + '='.repeat(60));
console.log('EXAMPLE 2: Advanced Features with Medium Dataset');
console.log('='.repeat(60));

try {
  const mediumData = JSON.parse(
    fs.readFileSync('./tests/test_data/sample_medium.json', 'utf8')
  );
  
  console.log(`\n📈 Analyzing ${mediumData.length} logs with all features...`);
  
  const advancedAnalysis = analyzeApiLogs(mediumData, {
    includeCostAnalysis: true,
    includeAnomalyDetection: true,
    includeRateLimitAnalysis: true,
    includeCachingAnalysis: true
  });
  
  console.log('\n💰 COST ANALYSIS');
  console.log(`Total Cost: $${advancedAnalysis.cost_analysis.total_cost_usd}`);
  console.log(`Cost Breakdown:`);
  console.log(`  - Requests: $${advancedAnalysis.cost_analysis.cost_breakdown.request_costs}`);
  console.log(`  - Execution: $${advancedAnalysis.cost_analysis.cost_breakdown.execution_costs}`);
  console.log(`  - Memory: $${advancedAnalysis.cost_analysis.cost_breakdown.memory_costs}`);
  console.log(`Optimization Potential: $${advancedAnalysis.cost_analysis.optimization_potential_usd}`);
  
  console.log('\n🎯 TOP CACHING OPPORTUNITIES');
  const topCachingOps = advancedAnalysis.caching_opportunities.caching_opportunities.slice(0, 3);
  topCachingOps.forEach((opp, i) => {
    console.log(`${i + 1}. ${opp.endpoint}`);
    console.log(`   - Potential Cache Hit Rate: ${opp.potential_cache_hit_rate}%`);
    console.log(`   - Cost Savings: $${opp.estimated_cost_savings_usd}`);
    console.log(`   - Recommended TTL: ${opp.recommended_ttl_minutes} minutes`);
  });
  
  console.log('\n🚨 ANOMALY DETECTION');
  if (advancedAnalysis.anomalies.length === 0) {
    console.log('  No anomalies detected');
  } else {
    advancedAnalysis.anomalies.slice(0, 5).forEach((anomaly, i) => {
      console.log(`${i + 1}. ${anomaly.type}: ${anomaly.severity}`);
      if (anomaly.endpoint) console.log(`   Endpoint: ${anomaly.endpoint}`);
      if (anomaly.normal_rate) console.log(`   Normal Rate: ${anomaly.normal_rate}, Actual: ${anomaly.actual_rate}`);
    });
  }
  
  console.log('\n📊 HOURLY DISTRIBUTION');
  const hours = Object.entries(advancedAnalysis.hourly_distribution).slice(0, 5);
  hours.forEach(([hour, count]) => {
    console.log(`  ${hour}: ${count} requests`);
  });
  
  console.log('\n👥 TOP USERS');
  advancedAnalysis.top_users_by_requests.slice(0, 3).forEach((user, i) => {
    console.log(`${i + 1}. ${user.user_id}: ${user.request_count} requests`);
  });
  
} catch (error) {
  console.error('Error reading medium dataset:', error.message);
}

// Example 3: Performance test with large dataset
console.log('\n\n' + '='.repeat(60));
console.log('EXAMPLE 3: Performance Test with Large Dataset');
console.log('='.repeat(60));

try {
  const largeData = JSON.parse(
    fs.readFileSync('./tests/test_data/sample_large.json', 'utf8')
  );
  
  console.log(`\n⚡ Analyzing ${largeData.length} logs (performance test)...`);
  
  const startTime = Date.now();
  const largeAnalysis = analyzeApiLogs(largeData);
  const endTime = Date.now();
  
  const duration = endTime - startTime;
  console.log(`✅ Completed in ${duration}ms`);
  console.log(`Status: ${duration < 2000 ? '✅ PASS (< 2 seconds)' : '❌ FAIL (> 2 seconds)'}`);
  
  console.log(`\nAnalysis Results:`);
  console.log(`  Total Requests: ${largeAnalysis.summary.total_requests}`);
  console.log(`  Unique Endpoints: ${largeAnalysis.endpoint_stats.length}`);
  console.log(`  Error Rate: ${largeAnalysis.summary.error_rate_percentage}%`);
  console.log(`  Performance Issues Found: ${largeAnalysis.performance_issues.length}`);
  console.log(`  Recommendations Generated: ${largeAnalysis.recommendations.length}`);
  
} catch (error) {
  console.error('Error reading large dataset:', error.message);
}

console.log('\n' + '='.repeat(60));
console.log('Examples completed!');
console.log('='.repeat(60));
