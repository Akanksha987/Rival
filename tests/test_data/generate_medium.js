/* Script to generate sample_medium.json with 1000 logs */
const fs = require('fs');
const path = require('path');

const endpoints = ['/api/users', '/api/payments', '/api/reports', '/api/search', '/api/products'];
const methods = ['GET', 'POST', 'PUT', 'DELETE'];
const statusCodes = [200, 201, 400, 404, 500, 503];

function generateLogEntry(index) {
  const endpoint = endpoints[Math.floor(Math.random() * endpoints.length)];
  const method = methods[Math.floor(Math.random() * methods.length)];
  
  // Higher chance of 200 for success
  const statusCode = Math.random() < 0.9 ? 200 : statusCodes[Math.floor(Math.random() * statusCodes.length)];
  
  const baseTime = new Date('2025-01-15T10:00:00Z').getTime();
  const timestamp = new Date(baseTime + (index * 5000)).toISOString();
  
  return {
    timestamp,
    endpoint,
    method,
    response_time_ms: Math.floor(Math.random() * 2000),
    status_code: statusCode,
    user_id: `user_${String(Math.floor(index / 10) + 1).padStart(3, '0')}`,
    request_size_bytes: Math.floor(Math.random() * 2048),
    response_size_bytes: Math.floor(Math.random() * 8192)
  };
}

const logs = Array(1000).fill(0).map((_, i) => generateLogEntry(i));

fs.writeFileSync(
  path.join(__dirname, 'sample_medium.json'),
  JSON.stringify(logs, null, 2)
);

console.log('Generated sample_medium.json with 1000 logs');
