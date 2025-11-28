/**
 * Configuration constants for API log analysis
 */

const CONFIG = {
  // Performance thresholds (milliseconds)
  RESPONSE_TIME_THRESHOLDS: {
    MEDIUM: 500,    // 500ms
    HIGH: 1000,     // 1 second
    CRITICAL: 2000  // 2 seconds
  },

  // Error rate thresholds (percentage)
  ERROR_RATE_THRESHOLDS: {
    MEDIUM: 5,      // 5%
    HIGH: 10,       // 10%
    CRITICAL: 15    // 15%
  },

  // Cost estimation (in USD)
  COST: {
    PER_REQUEST: 0.0001,
    PER_MILLISECOND: 0.000002,
    MEMORY: {
      SMALL: { max: 1024, cost: 0.00001 },        // 0-1KB
      MEDIUM: { max: 10240, cost: 0.00005 },      // 1-10KB
      LARGE: { max: Infinity, cost: 0.0001 }      // 10KB+
    }
  },

  // Rate limiting
  RATE_LIMITS: {
    PER_USER: {
      REQUESTS_PER_MINUTE: 100,
      REQUESTS_PER_HOUR: 1000
    },
    PER_ENDPOINT: {
      REQUESTS_PER_MINUTE: 500,
      REQUESTS_PER_HOUR: 5000
    }
  },

  // Anomaly detection
  ANOMALY: {
    REQUEST_SPIKE_MULTIPLIER: 3,        // 3x average rate
    RESPONSE_TIME_DEGRADATION_MULTIPLIER: 2,  // 2x normal average
    ERROR_CLUSTER_THRESHOLD: 10,         // 10 errors in 5 mins
    UNUSUAL_USER_PERCENTAGE: 50,         // Single user > 50% of requests
    TIME_WINDOW_MINUTES: 5
  },

  // Caching analysis
  CACHING: {
    MIN_REQUEST_FREQUENCY: 100,
    MIN_GET_REQUEST_RATIO: 0.8,          // 80%
    MAX_ERROR_RATE: 0.02,                // 2%
    CACHE_HIT_CONFIDENCE_THRESHOLD: 0.8  // 80%
  },

  // Analysis settings
  TOP_USERS_LIMIT: 5,
  RECOMMENDATION_COUNT: 5
};

module.exports = CONFIG;
