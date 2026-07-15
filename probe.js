/**
 * probe.js - Quickly tests different AA auth endpoint paths
 * Run with: node probe.js
 */
require('dotenv').config();
const https = require('https');

const BASE = 'community.cloud.automationanywhere.digital';
const USERNAME = process.env.AA_USERNAME;
const PASSWORD = process.env.AA_PASSWORD;

const ENDPOINTS = [
  '/v1/authentication',
  '/v2/authentication',
  '/v3/auth/authentication',
  '/api/v1/authentication',
  '/acs/authentication',
];

const body = JSON.stringify({ username: USERNAME, password: PASSWORD });

async function probe(path) {
  return new Promise((resolve) => {
    const options = {
      hostname: BASE,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
      timeout: 8000,
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        resolve({ path, status: res.statusCode, body: data.substring(0, 200) });
      });
    });

    req.on('error', (e) => resolve({ path, status: 'ERROR', body: e.message }));
    req.on('timeout', () => { req.destroy(); resolve({ path, status: 'TIMEOUT', body: '' }); });
    req.write(body);
    req.end();
  });
}

(async () => {
  console.log(`\nProbing endpoints on: https://${BASE}`);
  console.log(`Username: ${USERNAME}\n${'─'.repeat(60)}`);

  for (const ep of ENDPOINTS) {
    const result = await probe(ep);
    const icon = result.status === 200 ? '✅' : result.status === 401 ? '🔐' : result.status === 404 ? '❌' : '⚠️ ';
    console.log(`${icon} [${result.status}] POST ${result.path}`);
    if (result.body) console.log(`   → ${result.body}\n`);
  }
})();
