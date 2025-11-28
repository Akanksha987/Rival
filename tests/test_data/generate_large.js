/* Script to generate sample_large.json with 10000 logs */
const fs = require('fs');
const path = require('path');

const endpoints = [
  '/api/users', '/api/payments', '/api/reports', '/api/search', 
  '/api/products', '/api/orders', '/api/auth', '/api/analytics'
];
const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
const statusCodes = [200, 201, 204, 400, 401, 403, 404, 500, 502, 503];

function generateLogEntry(index) {
  const endpoint = endpoints[Math.floor(Math.random() * endpoints.length)];
  const method = methods[Math.floor(Math.random() * methods.length)];
  
  // Higher chance of 200 for success
  const isSuccess = Math.random() < 0.92;
  const statusCode = isSuccess ? 200 : statusCodes[Math.floor(Math.random() * statusCodes.length)];
  
  const baseTime = new Date('2025-01-15T00:00:00Z').getTime();
  const timestamp = new Date(baseTime + (index * 300)).toISOString(); // 300ms intervals
  
  return {
    timestamp,
    endpoint,
    method,
    response_time_ms: Math.floor(Math.random() * 2500),
    status_code: statusCode,
    user_id: `user_${String(Math.floor(Math.random() * 500) + 1).padStart(4, '0')}`,
    request_size_bytes: Math.floor(Math.random() * 4096),
    response_size_bytes: Math.floor(Math.random() * 15360)
  };
}

const logs = Array(10000).fill(0).map((_, i) => generateLogEntry(i));

fs.writeFileSync(
  path.join(__dirname, 'sample_large.json'),
  JSON.stringify(logs, null, 2)
);

console.log('Generated sample_large.json with 10000 logs');
