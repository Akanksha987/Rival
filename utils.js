/**
 * Utility functions for API log analysis
 */

const CONFIG = require('./config');

/**
 * Validates if a log entry has all required fields
 * @param {Object} log - The log entry to validate
 * @returns {Object} { valid: boolean, errors: string[] }
 */
function validateLogEntry(log) {
  const errors = [];
  const requiredFields = [
    'timestamp', 'endpoint', 'method', 'response_time_ms',
    'status_code', 'user_id', 'request_size_bytes', 'response_size_bytes'
  ];

  requiredFields.forEach(field => {
    if (!(field in log)) {
      errors.push(`Missing field: ${field}`);
    }
  });

  // Validate types and values
  if (log.response_time_ms !== undefined && typeof log.response_time_ms !== 'number') {
    errors.push('response_time_ms must be a number');
  }
  if (log.response_time_ms < 0) {
    errors.push('response_time_ms cannot be negative');
  }

  if (log.status_code !== undefined && typeof log.status_code !== 'number') {
    errors.push('status_code must be a number');
  }

  if (log.request_size_bytes !== undefined && log.request_size_bytes < 0) {
    errors.push('request_size_bytes cannot be negative');
  }

  if (log.response_size_bytes !== undefined && log.response_size_bytes < 0) {
    errors.push('response_size_bytes cannot be negative');
  }

  // Validate timestamp format
  if (log.timestamp && !isValidTimestamp(log.timestamp)) {
    errors.push('Invalid timestamp format');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Checks if a timestamp is valid ISO 8601 format
 * @param {string} timestamp - The timestamp to validate
 * @returns {boolean}
 */
function isValidTimestamp(timestamp) {
  if (typeof timestamp !== 'string') return false;
  const date = new Date(timestamp);
  return date instanceof Date && !isNaN(date);
}

/**
 * Checks if status code indicates an error
 * @param {number} statusCode - HTTP status code
 * @returns {boolean}
 */
function isErrorStatus(statusCode) {
  return statusCode >= 400;
}

/**
 * Gets severity level based on response time
 * @param {number} responseTimeMs - Response time in milliseconds
 * @returns {string} "low", "medium", "high", or "critical"
 */
function getResponseTimeSeverity(responseTimeMs) {
  if (responseTimeMs >= CONFIG.RESPONSE_TIME_THRESHOLDS.CRITICAL) return 'critical';
  if (responseTimeMs >= CONFIG.RESPONSE_TIME_THRESHOLDS.HIGH) return 'high';
  if (responseTimeMs >= CONFIG.RESPONSE_TIME_THRESHOLDS.MEDIUM) return 'medium';
  return 'low';
}

/**
 * Gets severity level based on error rate
 * @param {number} errorRatePercentage - Error rate as a percentage
 * @returns {string} "low", "medium", "high", or "critical"
 */
function getErrorRateSeverity(errorRatePercentage) {
  if (errorRatePercentage >= CONFIG.ERROR_RATE_THRESHOLDS.CRITICAL) return 'critical';
  if (errorRatePercentage >= CONFIG.ERROR_RATE_THRESHOLDS.HIGH) return 'high';
  if (errorRatePercentage >= CONFIG.ERROR_RATE_THRESHOLDS.MEDIUM) return 'medium';
  return 'low';
}

/**
 * Calculates memory cost based on response size
 * @param {number} responseSizeBytes - Response size in bytes
 * @returns {number} Cost in USD
 */
function calculateMemoryCost(responseSizeBytes) {
  const { MEMORY } = CONFIG.COST;

  if (responseSizeBytes < MEMORY.SMALL.max) {
    return MEMORY.SMALL.cost;
  } else if (responseSizeBytes < MEMORY.MEDIUM.max) {
    return MEMORY.MEDIUM.cost;
  } else {
    return MEMORY.LARGE.cost;
  }
}

/**
 * Parses timestamp and extracts hour
 * @param {string} timestamp - ISO 8601 timestamp
 * @returns {string} Hour in HH:00 format, or null if invalid
 */
function getHourFromTimestamp(timestamp) {
  try {
    const date = new Date(timestamp);
    if (isNaN(date)) return null;
    const hours = String(date.getUTCHours()).padStart(2, '0');
    return `${hours}:00`;
  } catch (e) {
    return null;
  }
}

/**
 * Groups logs by a specific field
 * @param {Array} logs - Array of log entries
 * @param {string} field - Field to group by
 * @returns {Object} Grouped logs
 */
function groupBy(logs, field) {
  return logs.reduce((acc, log) => {
    const key = log[field];
    if (!acc[key]) acc[key] = [];
    acc[key].push(log);
    return acc;
  }, {});
}

/**
 * Gets the most common value in an array
 * @param {Array} values - Array of values
 * @returns {*} Most common value or null
 */
function getMostCommon(values) {
  if (values.length === 0) return null;

  const frequency = {};
  let max = 0;
  let mostCommon = null;

  values.forEach(val => {
    frequency[val] = (frequency[val] || 0) + 1;
    if (frequency[val] > max) {
      max = frequency[val];
      mostCommon = val;
    }
  });

  return mostCommon;
}

/**
 * Calculates percentile of an array
 * @param {Array} sortedArray - Sorted array of numbers
 * @param {number} percentile - Percentile (0-100)
 * @returns {number}
 */
function getPercentile(sortedArray, percentile) {
  if (sortedArray.length === 0) return 0;
  const index = Math.ceil((percentile / 100) * sortedArray.length) - 1;
  return sortedArray[Math.max(0, index)];
}

module.exports = {
  validateLogEntry,
  isValidTimestamp,
  isErrorStatus,
  getResponseTimeSeverity,
  getErrorRateSeverity,
  calculateMemoryCost,
  getHourFromTimestamp,
  groupBy,
  getMostCommon,
  getPercentile
};
