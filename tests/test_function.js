/**
 * Unit and integration tests for API log analysis
 */

const analyzeApiLogs = require('../main');
const {
  validateLogEntry,
  isValidTimestamp,
  isErrorStatus,
  getResponseTimeSeverity,
  getErrorRateSeverity,
  calculateMemoryCost,
  getHourFromTimestamp,
  groupBy,
  getMostCommon
} = require('../utils');

describe('Utility Functions', () => {
  describe('validateLogEntry', () => {
    test('should validate a correct log entry', () => {
      const validLog = {
        timestamp: '2025-01-15T10:30:00Z',
        endpoint: '/api/users',
        method: 'GET',
        response_time_ms: 245,
        status_code: 200,
        user_id: 'user_123',
        request_size_bytes: 512,
        response_size_bytes: 2048
      };

      const result = validateLogEntry(validLog);
      expect(result.valid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    test('should detect missing fields', () => {
      const invalidLog = {
        timestamp: '2025-01-15T10:30:00Z',
        endpoint: '/api/users'
        // missing required fields
      };

      const result = validateLogEntry(invalidLog);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    test('should detect negative response time', () => {
      const invalidLog = {
        timestamp: '2025-01-15T10:30:00Z',
        endpoint: '/api/users',
        method: 'GET',
        response_time_ms: -100,
        status_code: 200,
        user_id: 'user_123',
        request_size_bytes: 512,
        response_size_bytes: 2048
      };

      const result = validateLogEntry(invalidLog);
      expect(result.valid).toBe(false);
    });

    test('should detect invalid timestamp', () => {
      const invalidLog = {
        timestamp: 'invalid-timestamp',
        endpoint: '/api/users',
        method: 'GET',
        response_time_ms: 245,
        status_code: 200,
        user_id: 'user_123',
        request_size_bytes: 512,
        response_size_bytes: 2048
      };

      const result = validateLogEntry(invalidLog);
      expect(result.valid).toBe(false);
    });
  });

  describe('isErrorStatus', () => {
    test('should return true for 4xx and 5xx status codes', () => {
      expect(isErrorStatus(400)).toBe(true);
      expect(isErrorStatus(404)).toBe(true);
      expect(isErrorStatus(500)).toBe(true);
      expect(isErrorStatus(503)).toBe(true);
    });

    test('should return false for 2xx and 3xx status codes', () => {
      expect(isErrorStatus(200)).toBe(false);
      expect(isErrorStatus(201)).toBe(false);
      expect(isErrorStatus(301)).toBe(false);
      expect(isErrorStatus(304)).toBe(false);
    });
  });

  describe('getResponseTimeSeverity', () => {
    test('should return correct severity levels', () => {
      expect(getResponseTimeSeverity(100)).toBe('low');
      expect(getResponseTimeSeverity(600)).toBe('medium');
      expect(getResponseTimeSeverity(1200)).toBe('high');
      expect(getResponseTimeSeverity(2500)).toBe('critical');
    });
  });

  describe('getErrorRateSeverity', () => {
    test('should return correct severity levels', () => {
      expect(getErrorRateSeverity(2)).toBe('low');
      expect(getErrorRateSeverity(7)).toBe('medium');
      expect(getErrorRateSeverity(12)).toBe('high');
      expect(getErrorRateSeverity(20)).toBe('critical');
    });
  });

  describe('calculateMemoryCost', () => {
    test('should calculate cost for small response', () => {
      const cost = calculateMemoryCost(512); // < 1KB
      expect(cost).toBe(0.00001);
    });

    test('should calculate cost for medium response', () => {
      const cost = calculateMemoryCost(5120); // 5KB
      expect(cost).toBe(0.00005);
    });

    test('should calculate cost for large response', () => {
      const cost = calculateMemoryCost(15360); // 15KB
      expect(cost).toBe(0.0001);
    });
  });

  describe('getHourFromTimestamp', () => {
    test('should extract hour from valid timestamp', () => {
      const hour = getHourFromTimestamp('2025-01-15T10:30:00Z');
      expect(hour).toBe('10:00');
    });

    test('should return null for invalid timestamp', () => {
      const hour = getHourFromTimestamp('invalid');
      expect(hour).toBe(null);
    });
  });

  describe('groupBy', () => {
    test('should group logs by endpoint', () => {
      const logs = [
        { endpoint: '/api/users', value: 1 },
        { endpoint: '/api/users', value: 2 },
        { endpoint: '/api/payments', value: 3 }
      ];

      const grouped = groupBy(logs, 'endpoint');
      expect(Object.keys(grouped).length).toBe(2);
      expect(grouped['/api/users'].length).toBe(2);
      expect(grouped['/api/payments'].length).toBe(1);
    });
  });

  describe('getMostCommon', () => {
    test('should find most common value', () => {
      const values = [200, 200, 200, 404, 500];
      expect(getMostCommon(values)).toBe(200);
    });

    test('should handle empty array', () => {
      expect(getMostCommon([])).toBe(null);
    });
  });
});

describe('Core Function: analyzeApiLogs', () => {
  const createLogEntry = (overrides = {}) => ({
    timestamp: '2025-01-15T10:30:00Z',
    endpoint: '/api/users',
    method: 'GET',
    response_time_ms: 245,
    status_code: 200,
    user_id: 'user_123',
    request_size_bytes: 512,
    response_size_bytes: 2048,
    ...overrides
  });

  describe('Input Validation', () => {
    test('should throw error if input is not an array', () => {
      expect(() => analyzeApiLogs(null)).toThrow('Input must be an array');
      expect(() => analyzeApiLogs({})).toThrow('Input must be an array');
      expect(() => analyzeApiLogs('string')).toThrow('Input must be an array');
    });

    test('should handle empty array', () => {
      const result = analyzeApiLogs([]);
      expect(result.summary.total_requests).toBe(0);
      expect(result.endpoint_stats.length).toBe(0);
      expect(result.performance_issues.length).toBe(0);
    });

    test('should throw error if no valid logs', () => {
      const invalidLogs = [
        { invalid: 'log' },
        { another: 'bad' }
      ];

      expect(() => analyzeApiLogs(invalidLogs)).toThrow('No valid log entries found');
    });

    test('should handle single log entry', () => {
      const logs = [createLogEntry()];
      const result = analyzeApiLogs(logs);

      expect(result.summary.total_requests).toBe(1);
      expect(result.endpoint_stats.length).toBe(1);
      expect(result.endpoint_stats[0].request_count).toBe(1);
    });
  });

  describe('Summary Calculation', () => {
    test('should calculate correct summary statistics', () => {
      const logs = [
        createLogEntry({ response_time_ms: 100 }),
        createLogEntry({ response_time_ms: 200 }),
        createLogEntry({ response_time_ms: 300 })
      ];

      const result = analyzeApiLogs(logs);
      expect(result.summary.total_requests).toBe(3);
      expect(result.summary.avg_response_time_ms).toBe(200);
      expect(result.summary.error_rate_percentage).toBe(0);
    });

    test('should calculate error rate correctly', () => {
      const logs = [
        createLogEntry({ status_code: 200 }),
        createLogEntry({ status_code: 200 }),
        createLogEntry({ status_code: 500 }),
        createLogEntry({ status_code: 404 })
      ];

      const result = analyzeApiLogs(logs);
      expect(result.summary.error_rate_percentage).toBe(50);
    });

    test('should identify time range correctly', () => {
      const logs = [
        createLogEntry({ timestamp: '2025-01-15T10:00:00Z' }),
        createLogEntry({ timestamp: '2025-01-15T11:00:00Z' })
      ];

      const result = analyzeApiLogs(logs);
      expect(result.summary.time_range.start).toBe('2025-01-15T10:00:00Z');
      expect(result.summary.time_range.end).toBe('2025-01-15T11:00:00Z');
    });
  });

  describe('Endpoint Statistics', () => {
    test('should calculate per-endpoint stats correctly', () => {
      const logs = [
        createLogEntry({ endpoint: '/api/users', response_time_ms: 100 }),
        createLogEntry({ endpoint: '/api/users', response_time_ms: 200 }),
        createLogEntry({ endpoint: '/api/payments', response_time_ms: 500 })
      ];

      const result = analyzeApiLogs(logs);
      const usersEndpoint = result.endpoint_stats.find(e => e.endpoint === '/api/users');

      expect(usersEndpoint.request_count).toBe(2);
      expect(usersEndpoint.avg_response_time_ms).toBe(150);
      expect(usersEndpoint.slowest_request_ms).toBe(200);
      expect(usersEndpoint.fastest_request_ms).toBe(100);
    });

    test('should calculate error counts per endpoint', () => {
      const logs = [
        createLogEntry({ endpoint: '/api/users', status_code: 200 }),
        createLogEntry({ endpoint: '/api/users', status_code: 500 }),
        createLogEntry({ endpoint: '/api/payments', status_code: 400 })
      ];

      const result = analyzeApiLogs(logs);
      const usersEndpoint = result.endpoint_stats.find(e => e.endpoint === '/api/users');

      expect(usersEndpoint.error_count).toBe(1);
    });

    test('should identify most common status code', () => {
      const logs = [
        createLogEntry({ endpoint: '/api/users', status_code: 200 }),
        createLogEntry({ endpoint: '/api/users', status_code: 200 }),
        createLogEntry({ endpoint: '/api/users', status_code: 404 })
      ];

      const result = analyzeApiLogs(logs);
      const usersEndpoint = result.endpoint_stats.find(e => e.endpoint === '/api/users');

      expect(usersEndpoint.most_common_status).toBe(200);
    });
  });

  describe('Performance Issues Detection', () => {
    test('should detect slow endpoints', () => {
      const logs = [
        createLogEntry({ endpoint: '/api/slow', response_time_ms: 1200 })
      ];

      const result = analyzeApiLogs(logs);
      const slowIssue = result.performance_issues.find(
        i => i.type === 'slow_endpoint' && i.endpoint === '/api/slow'
      );

      expect(slowIssue).toBeDefined();
      expect(slowIssue.severity).toBe('high');
    });

    test('should detect critical performance issues', () => {
      const logs = [
        createLogEntry({ endpoint: '/api/critical', response_time_ms: 2500 })
      ];

      const result = analyzeApiLogs(logs);
      const criticalIssue = result.performance_issues.find(
        i => i.type === 'slow_endpoint' && i.endpoint === '/api/critical'
      );

      expect(criticalIssue.severity).toBe('critical');
    });

    test('should detect high error rates', () => {
      const logs = Array(10).fill(0).map((_, i) =>
        createLogEntry({
          endpoint: '/api/broken',
          status_code: i < 8 ? 500 : 200  // 80% error rate
        })
      );

      const result = analyzeApiLogs(logs);
      const errorIssue = result.performance_issues.find(
        i => i.type === 'high_error_rate' && i.endpoint === '/api/broken'
      );

      expect(errorIssue).toBeDefined();
      expect(errorIssue.severity).toBe('critical');
    });
  });

  describe('Hourly Distribution', () => {
    test('should calculate hourly distribution correctly', () => {
      const logs = [
        createLogEntry({ timestamp: '2025-01-15T10:15:00Z' }),
        createLogEntry({ timestamp: '2025-01-15T10:45:00Z' }),
        createLogEntry({ timestamp: '2025-01-15T11:30:00Z' })
      ];

      const result = analyzeApiLogs(logs);
      expect(result.hourly_distribution['10:00']).toBe(2);
      expect(result.hourly_distribution['11:00']).toBe(1);
    });
  });

  describe('Top Users', () => {
    test('should identify top users by request count', () => {
      const logs = [
        createLogEntry({ user_id: 'user_1' }),
        createLogEntry({ user_id: 'user_1' }),
        createLogEntry({ user_id: 'user_2' }),
        createLogEntry({ user_id: 'user_3' })
      ];

      const result = analyzeApiLogs(logs);
      expect(result.top_users_by_requests[0].user_id).toBe('user_1');
      expect(result.top_users_by_requests[0].request_count).toBe(2);
    });

    test('should limit to top 5 users', () => {
      const logs = Array(10).fill(0).map((_, i) =>
        createLogEntry({ user_id: `user_${i}` })
      );

      const result = analyzeApiLogs(logs);
      expect(result.top_users_by_requests.length).toBeLessThanOrEqual(5);
    });
  });

  describe('Advanced Features', () => {
    test('should calculate cost analysis when requested', () => {
      const logs = [createLogEntry()];
      const result = analyzeApiLogs(logs, { includeCostAnalysis: true });

      expect(result.cost_analysis).toBeDefined();
      expect(result.cost_analysis.total_cost_usd).toBeGreaterThan(0);
      expect(result.cost_analysis.cost_breakdown).toBeDefined();
      expect(result.cost_analysis.cost_by_endpoint).toBeDefined();
    });

    test('should detect anomalies when requested', () => {
      const logs = Array(150).fill(0).map((_, i) =>
        createLogEntry({
          timestamp: '2025-01-15T10:30:00Z',
          user_id: i % 2 === 0 ? 'anomalous_user' : 'normal_user'
        })
      );

      const result = analyzeApiLogs(logs, { includeAnomalyDetection: true });
      expect(result.anomalies).toBeDefined();
    });

    test('should analyze rate limits when requested', () => {
      const logs = [createLogEntry()];
      const result = analyzeApiLogs(logs, { includeRateLimitAnalysis: true });

      expect(result.rate_limit_violations).toBeDefined();
      expect(result.rate_limit_violations.user_violations).toBeDefined();
      expect(result.rate_limit_violations.endpoint_violations).toBeDefined();
    });

    test('should analyze caching opportunities when requested', () => {
      const logs = Array(150).fill(0).map((_, i) =>
        createLogEntry({
          endpoint: '/api/users',
          method: 'GET',
          status_code: 200,
          response_time_ms: 100 + Math.random() * 100
        })
      );

      const result = analyzeApiLogs(logs, { includeCachingAnalysis: true });
      expect(result.caching_opportunities).toBeDefined();
    });
  });

  describe('Recommendations', () => {
    test('should generate caching recommendations for suitable endpoints', () => {
      const logs = Array(200).fill(0).map((_, i) =>
        createLogEntry({
          endpoint: '/api/users',
          method: 'GET',
          status_code: 200
        })
      );

      const result = analyzeApiLogs(logs);
      const cachingRec = result.recommendations.find(r => r.includes('caching'));

      expect(cachingRec).toBeDefined();
    });

    test('should generate performance recommendations', () => {
      const logs = [
        createLogEntry({ endpoint: '/api/slow', response_time_ms: 1500 })
      ];

      const result = analyzeApiLogs(logs);
      const perfRec = result.recommendations.find(r => r.includes('performance'));

      expect(perfRec).toBeDefined();
    });
  });
});

describe('Edge Cases', () => {
  test('should handle malformed data gracefully', () => {
    const logs = [
      {
        timestamp: '2025-01-15T10:30:00Z',
        endpoint: '/api/users',
        method: 'GET',
        response_time_ms: 245,
        status_code: 200,
        user_id: 'user_123',
        request_size_bytes: 512,
        response_size_bytes: 2048
      },
      {
        // missing fields - will be filtered out
        endpoint: '/api/users'
      }
    ];

    expect(() => analyzeApiLogs(logs)).not.toThrow();
  });

  test('should handle negative response sizes', () => {
    const logs = [
      {
        timestamp: '2025-01-15T10:30:00Z',
        endpoint: '/api/users',
        method: 'GET',
        response_time_ms: 245,
        status_code: 200,
        user_id: 'user_123',
        request_size_bytes: 512,
        response_size_bytes: -100  // invalid
      }
    ];

    expect(() => analyzeApiLogs(logs)).toThrow();
  });

  test('should handle large datasets efficiently', () => {
    const logs = [];
    for (let i = 0; i < 10000; i++) {
      logs.push({
        timestamp: new Date(Date.now() - Math.random() * 3600000).toISOString(),
        endpoint: `/api/endpoint_${i % 10}`,
        method: i % 10 < 8 ? 'GET' : 'POST',
        response_time_ms: Math.floor(Math.random() * 2000),
        status_code: Math.random() < 0.95 ? 200 : 500,
        user_id: `user_${i % 100}`,
        request_size_bytes: Math.floor(Math.random() * 5000),
        response_size_bytes: Math.floor(Math.random() * 10000)
      });
    }

    const startTime = Date.now();
    const result = analyzeApiLogs(logs);
    const endTime = Date.now();

    expect(result.summary.total_requests).toBe(10000);
    expect(endTime - startTime).toBeLessThan(2000); // Should complete in < 2 seconds
  });
});
