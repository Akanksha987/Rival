/**
 * Rival.io API Log Analysis Tool
 * Main function for comprehensive API analytics
 */

const CONFIG = require('./config');
const {
  validateLogEntry,
  isErrorStatus,
  getResponseTimeSeverity,
  getErrorRateSeverity,
  calculateMemoryCost,
  getHourFromTimestamp,
  groupBy,
  getMostCommon
} = require('./utils');

/**
 * Analyzes API logs and generates comprehensive analytics
 * @param {Array} logs - Array of API call log objects
 * @param {Object} options - Optional configuration overrides
 * @returns {Object} Comprehensive analytics report
 * @throws {Error} If input validation fails
 */
function analyzeApiLogs(logs, options = {}) {
  // Input validation
  if (!Array.isArray(logs)) {
    throw new Error('Input must be an array of log entries');
  }

  // Handle empty logs
  if (logs.length === 0) {
    return {
      summary: {
        total_requests: 0,
        time_range: { start: null, end: null },
        avg_response_time_ms: 0,
        error_rate_percentage: 0
      },
      endpoint_stats: [],
      performance_issues: [],
      recommendations: [],
      hourly_distribution: {},
      top_users_by_requests: []
    };
  }

  // Validate and filter logs
  const validLogs = [];
  const invalidLogs = [];

  logs.forEach((log, index) => {
    const validation = validateLogEntry(log);
    if (validation.valid) {
      validLogs.push(log);
    } else {
      invalidLogs.push({ index, errors: validation.errors });
    }
  });

  if (validLogs.length === 0) {
    throw new Error(`No valid log entries found. All ${logs.length} entries are malformed.`);
  }

  // Calculate summary statistics
  const summary = calculateSummary(validLogs);

  // Calculate endpoint statistics
  const endpointStats = calculateEndpointStats(validLogs);

  // Detect performance issues
  const performanceIssues = detectPerformanceIssues(endpointStats);

  // Generate recommendations
  const recommendations = generateRecommendations(endpointStats, validLogs, performanceIssues);

  // Calculate hourly distribution
  const hourlyDistribution = calculateHourlyDistribution(validLogs);

  // Get top users
  const topUsers = getTopUsersByRequests(validLogs);

  // Assemble the response
  const result = {
    summary,
    endpoint_stats: endpointStats,
    performance_issues: performanceIssues,
    recommendations,
    hourly_distribution: hourlyDistribution,
    top_users_by_requests: topUsers
  };

  // Add advanced features if requested
  if (options.includeCostAnalysis) {
    result.cost_analysis = calculateCostAnalysis(validLogs, endpointStats);
  }

  if (options.includeAnomalyDetection) {
    result.anomalies = detectAnomalies(validLogs, endpointStats);
  }

  if (options.includeRateLimitAnalysis) {
    const rateLimitConfig = options.rateLimitConfig || CONFIG.RATE_LIMITS;
    result.rate_limit_violations = analyzeRateLimits(validLogs, rateLimitConfig);
  }

  if (options.includeCachingAnalysis) {
    result.caching_opportunities = analyzeCachingOpportunities(endpointStats, validLogs);
  }

  return result;
}

/**
 * Calculates summary statistics
 * @private
 */
function calculateSummary(logs) {
  const responseTimes = logs.map(l => l.response_time_ms);
  const errorCount = logs.filter(l => isErrorStatus(l.status_code)).length;

  // Parse and sort timestamps
  const timestamps = logs
    .map(l => ({ timestamp: l.timestamp, date: new Date(l.timestamp) }))
    .sort((a, b) => a.date - b.date);

  return {
    total_requests: logs.length,
    time_range: {
      start: timestamps[0]?.timestamp || null,
      end: timestamps[timestamps.length - 1]?.timestamp || null
    },
    avg_response_time_ms: parseFloat((responseTimes.reduce((a, b) => a + b, 0) / logs.length).toFixed(2)),
    error_rate_percentage: parseFloat(((errorCount / logs.length) * 100).toFixed(2))
  };
}

/**
 * Calculates per-endpoint statistics
 * @private
 */
function calculateEndpointStats(logs) {
  const grouped = groupBy(logs, 'endpoint');
  const stats = [];

  for (const endpoint in grouped) {
    const endpointLogs = grouped[endpoint];
    const responseTimes = endpointLogs.map(l => l.response_time_ms);
    const statusCodes = endpointLogs.map(l => l.status_code);
    const errors = endpointLogs.filter(l => isErrorStatus(l.status_code));

    stats.push({
      endpoint,
      request_count: endpointLogs.length,
      avg_response_time_ms: parseFloat((responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length).toFixed(2)),
      slowest_request_ms: Math.max(...responseTimes),
      fastest_request_ms: Math.min(...responseTimes),
      error_count: errors.length,
      most_common_status: getMostCommon(statusCodes)
    });
  }

  return stats.sort((a, b) => b.request_count - a.request_count);
}

/**
 * Detects performance issues
 * @private
 */
function detectPerformanceIssues(endpointStats) {
  const issues = [];

  endpointStats.forEach(endpoint => {
    // Check for slow endpoints
    if (endpoint.avg_response_time_ms >= CONFIG.RESPONSE_TIME_THRESHOLDS.MEDIUM) {
      const severity = getResponseTimeSeverity(endpoint.avg_response_time_ms);
      issues.push({
        type: 'slow_endpoint',
        endpoint: endpoint.endpoint,
        avg_response_time_ms: endpoint.avg_response_time_ms,
        threshold_ms: CONFIG.RESPONSE_TIME_THRESHOLDS.MEDIUM,
        severity
      });
    }

    // Check for high error rates
    if (endpoint.request_count > 0) {
      const errorRate = (endpoint.error_count / endpoint.request_count) * 100;
      if (errorRate >= CONFIG.ERROR_RATE_THRESHOLDS.MEDIUM) {
        const severity = getErrorRateSeverity(errorRate);
        issues.push({
          type: 'high_error_rate',
          endpoint: endpoint.endpoint,
          error_rate_percentage: parseFloat(errorRate.toFixed(2)),
          severity
        });
      }
    }
  });

  return issues.sort((a, b) => {
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    return severityOrder[a.severity] - severityOrder[b.severity];
  });
}

/**
 * Generates actionable recommendations
 * @private
 */
function generateRecommendations(endpointStats, logs, performanceIssues) {
  const recommendations = [];
  const totalRequests = logs.length;

  // Caching recommendations
  endpointStats.forEach(endpoint => {
    if (endpoint.request_count > 100) {
      const getRequests = logs.filter(l => l.endpoint === endpoint.endpoint && l.method === 'GET').length;
      const getPercentage = (getRequests / endpoint.request_count) * 100;

      if (getPercentage > 80 && endpoint.error_count / endpoint.request_count < 0.02) {
        const cacheHitRate = Math.floor(getPercentage);
        recommendations.push(
          `Consider caching for ${endpoint.endpoint} (${endpoint.request_count} requests, ` +
          `${cacheHitRate}% cache-hit potential)`
        );
      }
    }
  });

  // Performance recommendations
  performanceIssues.forEach(issue => {
    if (issue.type === 'slow_endpoint') {
      recommendations.push(
        `Investigate ${issue.endpoint} performance (avg ${issue.avg_response_time_ms}ms exceeds ` +
        `${issue.threshold_ms}ms threshold)`
      );
    }

    if (issue.type === 'high_error_rate') {
      recommendations.push(
        `Alert: ${issue.endpoint} has ${issue.error_rate_percentage}% error rate`
      );
    }
  });

  // Scale recommendations
  const largeEndpoints = endpointStats.filter(e => e.request_count > totalRequests * 0.3);
  if (largeEndpoints.length > 0) {
    recommendations.push(
      `Monitor ${largeEndpoints[0].endpoint} closely - handles ${largeEndpoints[0].request_count} ` +
      `requests (${Math.floor((largeEndpoints[0].request_count / totalRequests) * 100)}% of traffic)`
    );
  }

  return recommendations.slice(0, CONFIG.RECOMMENDATION_COUNT);
}

/**
 * Calculates hourly distribution of requests
 * @private
 */
function calculateHourlyDistribution(logs) {
  const distribution = {};

  logs.forEach(log => {
    const hour = getHourFromTimestamp(log.timestamp);
    if (hour) {
      distribution[hour] = (distribution[hour] || 0) + 1;
    }
  });

  // Sort by hour
  return Object.keys(distribution)
    .sort()
    .reduce((acc, hour) => {
      acc[hour] = distribution[hour];
      return acc;
    }, {});
}

/**
 * Gets top N users by request count
 * @private
 */
function getTopUsersByRequests(logs, limit = CONFIG.TOP_USERS_LIMIT) {
  const userCounts = {};

  logs.forEach(log => {
    userCounts[log.user_id] = (userCounts[log.user_id] || 0) + 1;
  });

  return Object.entries(userCounts)
    .map(([user_id, request_count]) => ({ user_id, request_count }))
    .sort((a, b) => b.request_count - a.request_count)
    .slice(0, limit);
}

/**
 * ADVANCED FEATURE 1: Calculates cost analysis
 * @private
 */
function calculateCostAnalysis(logs, endpointStats) {
  const { COST } = CONFIG;
  let requestCosts = 0;
  let executionCosts = 0;
  let memoryCosts = 0;

  logs.forEach(log => {
    requestCosts += COST.PER_REQUEST;
    executionCosts += log.response_time_ms * COST.PER_MILLISECOND;
    memoryCosts += calculateMemoryCost(log.response_size_bytes);
  });

  // Calculate cost by endpoint
  const costByEndpoint = endpointStats.map(endpoint => {
    const endpointLogs = logs.filter(l => l.endpoint === endpoint.endpoint);
    let endpointCost = 0;

    endpointLogs.forEach(log => {
      endpointCost += COST.PER_REQUEST;
      endpointCost += log.response_time_ms * COST.PER_MILLISECOND;
      endpointCost += calculateMemoryCost(log.response_size_bytes);
    });

    return {
      endpoint: endpoint.endpoint,
      total_cost: parseFloat(endpointCost.toFixed(2)),
      cost_per_request: parseFloat((endpointCost / endpoint.request_count).toFixed(6))
    };
  });

  const totalCost = requestCosts + executionCosts + memoryCosts;

  return {
    total_cost_usd: parseFloat(totalCost.toFixed(2)),
    cost_breakdown: {
      request_costs: parseFloat(requestCosts.toFixed(2)),
      execution_costs: parseFloat(executionCosts.toFixed(2)),
      memory_costs: parseFloat(memoryCosts.toFixed(2))
    },
    cost_by_endpoint: costByEndpoint,
    optimization_potential_usd: parseFloat((totalCost * 0.15).toFixed(2))
  };
}

/**
 * ADVANCED FEATURE 2: Detects anomalies in API usage
 * @private
 */
function detectAnomalies(logs, endpointStats) {
  const anomalies = [];

  // Detect request spikes per endpoint
  const endpointTimeBuckets = {};
  logs.forEach(log => {
    const hour = getHourFromTimestamp(log.timestamp);
    const key = `${log.endpoint}_${hour}`;

    if (!endpointTimeBuckets[key]) {
      endpointTimeBuckets[key] = { count: 0, timestamp: log.timestamp, endpoint: log.endpoint };
    }
    endpointTimeBuckets[key].count++;
  });

  // Check for spikes
  endpointStats.forEach(endpoint => {
    const endpointLogs = logs.filter(l => l.endpoint === endpoint.endpoint);
    const avgRatePerHour = endpointLogs.length / (Object.keys(groupBy(endpointLogs, l => getHourFromTimestamp(l.timestamp))).length || 1);

    for (const key in endpointTimeBuckets) {
      if (key.startsWith(endpoint.endpoint)) {
        const bucket = endpointTimeBuckets[key];
        if (bucket.count > avgRatePerHour * CONFIG.ANOMALY.REQUEST_SPIKE_MULTIPLIER) {
          anomalies.push({
            type: 'request_spike',
            endpoint: bucket.endpoint,
            timestamp: bucket.timestamp,
            normal_rate: Math.round(avgRatePerHour),
            actual_rate: bucket.count,
            severity: bucket.count > avgRatePerHour * 5 ? 'critical' : 'high'
          });
        }
      }
    }
  });

  // Detect error clusters
  const errorLogs = logs.filter(l => isErrorStatus(l.status_code));
  const errorClusters = {};

  errorLogs.forEach(log => {
    const hour = getHourFromTimestamp(log.timestamp);
    const key = `${log.endpoint}_${hour}`;
    errorClusters[key] = (errorClusters[key] || 0) + 1;
  });

  for (const key in errorClusters) {
    if (errorClusters[key] > CONFIG.ANOMALY.ERROR_CLUSTER_THRESHOLD) {
      const [endpoint] = key.split('_');
      anomalies.push({
        type: 'error_cluster',
        endpoint,
        time_window: key.split('_')[1],
        error_count: errorClusters[key],
        severity: errorClusters[key] > 20 ? 'critical' : 'high'
      });
    }
  }

  // Detect unusual user behavior
  const userRequestCounts = logs.reduce((acc, log) => {
    acc[log.user_id] = (acc[log.user_id] || 0) + 1;
    return acc;
  }, {});

  const totalRequests = logs.length;
  for (const userId in userRequestCounts) {
    const percentage = (userRequestCounts[userId] / totalRequests) * 100;
    if (percentage > CONFIG.ANOMALY.UNUSUAL_USER_PERCENTAGE) {
      anomalies.push({
        type: 'unusual_user_behavior',
        user_id: userId,
        request_percentage: parseFloat(percentage.toFixed(2)),
        request_count: userRequestCounts[userId],
        severity: 'high'
      });
    }
  }

  return anomalies;
}

/**
 * ADVANCED FEATURE 3: Analyzes rate limit violations
 * @private
 */
function analyzeRateLimits(logs, rateLimitConfig) {
  const violations = {
    user_violations: [],
    endpoint_violations: [],
    total_violations: 0
  };

  // Analyze per-user rate limits
  const userTimestamps = {};
  logs.forEach(log => {
    if (!userTimestamps[log.user_id]) {
      userTimestamps[log.user_id] = [];
    }
    userTimestamps[log.user_id].push(new Date(log.timestamp));
  });

  for (const userId in userTimestamps) {
    const timestamps = userTimestamps[userId].sort((a, b) => a - b);

    // Check per-minute limit
    for (let i = 0; i < timestamps.length; i++) {
      const minute = new Date(timestamps[i]);
      minute.setSeconds(0, 0);
      const nextMinute = new Date(minute);
      nextMinute.setMinutes(nextMinute.getMinutes() + 1);

      const requestsInMinute = timestamps.filter(t => t >= minute && t < nextMinute).length;

      if (requestsInMinute > rateLimitConfig.PER_USER.REQUESTS_PER_MINUTE) {
        violations.user_violations.push({
          user_id: userId,
          violation_type: 'per_minute',
          limit: rateLimitConfig.PER_USER.REQUESTS_PER_MINUTE,
          actual: requestsInMinute,
          timestamp: timestamps[i].toISOString()
        });
        violations.total_violations++;
        break;
      }
    }

    // Check per-hour limit
    for (let i = 0; i < timestamps.length; i++) {
      const hour = new Date(timestamps[i]);
      hour.setMinutes(0, 0, 0);
      const nextHour = new Date(hour);
      nextHour.setHours(nextHour.getHours() + 1);

      const requestsInHour = timestamps.filter(t => t >= hour && t < nextHour).length;

      if (requestsInHour > rateLimitConfig.PER_USER.REQUESTS_PER_HOUR) {
        violations.user_violations.push({
          user_id: userId,
          violation_type: 'per_hour',
          limit: rateLimitConfig.PER_USER.REQUESTS_PER_HOUR,
          actual: requestsInHour,
          timestamp: timestamps[i].toISOString()
        });
        violations.total_violations++;
        break;
      }
    }
  }

  // Analyze per-endpoint rate limits
  const endpointTimestamps = {};
  logs.forEach(log => {
    if (!endpointTimestamps[log.endpoint]) {
      endpointTimestamps[log.endpoint] = [];
    }
    endpointTimestamps[log.endpoint].push(new Date(log.timestamp));
  });

  for (const endpoint in endpointTimestamps) {
    const timestamps = endpointTimestamps[endpoint].sort((a, b) => a - b);

    // Check per-minute limit
    for (let i = 0; i < timestamps.length; i++) {
      const minute = new Date(timestamps[i]);
      minute.setSeconds(0, 0);
      const nextMinute = new Date(minute);
      nextMinute.setMinutes(nextMinute.getMinutes() + 1);

      const requestsInMinute = timestamps.filter(t => t >= minute && t < nextMinute).length;

      if (requestsInMinute > rateLimitConfig.PER_ENDPOINT.REQUESTS_PER_MINUTE) {
        violations.endpoint_violations.push({
          endpoint,
          violation_type: 'per_minute',
          limit: rateLimitConfig.PER_ENDPOINT.REQUESTS_PER_MINUTE,
          actual: requestsInMinute
        });
        violations.total_violations++;
        break;
      }
    }

    // Check per-hour limit
    for (let i = 0; i < timestamps.length; i++) {
      const hour = new Date(timestamps[i]);
      hour.setMinutes(0, 0, 0);
      const nextHour = new Date(hour);
      nextHour.setHours(nextHour.getHours() + 1);

      const requestsInHour = timestamps.filter(t => t >= hour && t < nextHour).length;

      if (requestsInHour > rateLimitConfig.PER_ENDPOINT.REQUESTS_PER_HOUR) {
        violations.endpoint_violations.push({
          endpoint,
          violation_type: 'per_hour',
          limit: rateLimitConfig.PER_ENDPOINT.REQUESTS_PER_HOUR,
          actual: requestsInHour
        });
        violations.total_violations++;
        break;
      }
    }
  }

  return violations;
}

/**
 * ADVANCED FEATURE 4: Analyzes caching opportunities
 * @private
 */
function analyzeCachingOpportunities(endpointStats, logs) {
  const { CACHING } = CONFIG;
  const opportunities = [];
  let totalRequestsSaved = 0;
  let totalCostSavings = 0;

  endpointStats.forEach(endpoint => {
    // Check minimum request frequency
    if (endpoint.request_count < CACHING.MIN_REQUEST_FREQUENCY) {
      return;
    }

    // Check GET request ratio
    const getRequests = logs.filter(
      l => l.endpoint === endpoint.endpoint && l.method === 'GET'
    ).length;
    const getRatio = getRequests / endpoint.request_count;

    if (getRatio < CACHING.MIN_GET_REQUEST_RATIO) {
      return;
    }

    // Check error rate
    const errorRate = endpoint.error_count / endpoint.request_count;
    if (errorRate > CACHING.MAX_ERROR_RATE) {
      return;
    }

    // Calculate caching metrics
    const cacheHitRate = Math.floor(getRatio * 100);
    const requestsSaved = Math.floor(getRequests * 0.8); // Assume 80% of GET requests hit cache
    const costSavingsPerRequest = 0.0001 + (endpoint.avg_response_time_ms * 0.000002);
    const costSavings = requestsSaved * costSavingsPerRequest;

    opportunities.push({
      endpoint: endpoint.endpoint,
      potential_cache_hit_rate: cacheHitRate,
      current_requests: endpoint.request_count,
      potential_requests_saved: requestsSaved,
      estimated_cost_savings_usd: parseFloat(costSavings.toFixed(2)),
      recommended_ttl_minutes: cacheHitRate > 90 ? 30 : cacheHitRate > 70 ? 15 : 5,
      recommendation_confidence: getRatio > 0.95 && errorRate < 0.01 ? 'high' : 'medium'
    });

    totalRequestsSaved += requestsSaved;
    totalCostSavings += costSavings;
  });

  // Sort by potential savings
  opportunities.sort((a, b) => b.estimated_cost_savings_usd - a.estimated_cost_savings_usd);

  return {
    caching_opportunities: opportunities,
    total_potential_savings: {
      requests_eliminated: totalRequestsSaved,
      cost_savings_usd: parseFloat(totalCostSavings.toFixed(2)),
      performance_improvement_ms: totalRequestsSaved * 50 // Estimate 50ms saved per cached request
    }
  };
}

module.exports = analyzeApiLogs;
