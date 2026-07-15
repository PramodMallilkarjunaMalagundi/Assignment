/**
 * probe2.js - Tests the correct AA auth flow for SSO-enabled community edition
 * Tries fetching a token via the client credentials / pre-auth approach
 * Run with: node probe2.js
 */
require('dotenv').config();
const https = require('https');

const BASE = 'community.cloud.automationanywhere.digital';
const USERNAME = process.env.AA_USERNAME;
const PASSWORD = process.env.AA_PASSWORD;

function httpsPost(path, body, headers = {}) {
  return new Promise((resolve) => {
    const bodyStr = JSON.stringify(body);
    const options = {
      hostname: BASE,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(bodyStr),
        ...headers,
      },
      timeout: 10000,
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        let parsed = null;
        try { parsed = JSON.parse(data); } catch (_) {}
        resolve({ status: res.statusCode, body: parsed || data });
      });
    });
    req.on('error', (e) => resolve({ status: 'ERROR', body: e.message }));
    req.on('timeout', () => { req.destroy(); resolve({ status: 'TIMEOUT', body: '' }); });
    req.write(bodyStr);
    req.end();
  });
}

function httpsGet(path, headers = {}) {
  return new Promise((resolve) => {
    const options = {
      hostname: BASE,
      path,
      method: 'GET',
      headers: { 'Content-Type': 'application/json', ...headers },
      timeout: 10000,
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => {
        let parsed = null;
        try { parsed = JSON.parse(data); } catch (_) {}
        resolve({ status: res.statusCode, body: parsed || data });
      });
    });
    req.on('error', (e) => resolve({ status: 'ERROR', body: e.message }));
    req.on('timeout', () => { req.destroy(); resolve({ status: 'TIMEOUT', body: '' }); });
    req.end();
  });
}

(async () => {
  console.log('\n=== Step 1: Try fetching a pre-auth/client token ===');

  // Try getting a pre-auth token first (needed for SSO flows)
  const preAuth = await httpsPost('/v1/authentication/token', {
    username: USERNAME,
    password: PASSWORD,
  });
  console.log(`[${preAuth.status}] /v1/authentication/token`);
  console.log(JSON.stringify(preAuth.body, null, 2));

  console.log('\n=== Step 2: Try with multipleLogin flag ===');
  const multiLogin = await httpsPost('/v3/auth/authentication', {
    username: USERNAME,
    password: PASSWORD,
    multipleLogin: true,
  });
  console.log(`[${multiLogin.status}] /v3/auth/authentication (multipleLogin)`);
  console.log(JSON.stringify(multiLogin.body, null, 2));

  console.log('\n=== Step 3: Try /v3/authentication ===');
  const v3 = await httpsPost('/v3/authentication', {
    username: USERNAME,
    password: PASSWORD,
  });
  console.log(`[${v3.status}] /v3/authentication`);
  console.log(JSON.stringify(v3.body, null, 2));

  console.log('\n=== Step 4: Check available API versions (GET /v1) ===');
  const apiRoot = await httpsGet('/v1');
  console.log(`[${apiRoot.status}] GET /v1`);
  console.log(JSON.stringify(apiRoot.body, null, 2));

  console.log('\n=== Step 5: Try /v1/authentication without X-Authorization header ===');
  const v1Direct = await httpsPost('/v1/authentication', {
    username: USERNAME,
    password: PASSWORD,
    multipleLogin: false,
  }, { 'Connection': 'keep-alive' });
  console.log(`[${v1Direct.status}] /v1/authentication (keep-alive)`);
  console.log(JSON.stringify(v1Direct.body, null, 2));

})();
