/**
 * AuthService - Handles Automation Anywhere authentication via API
 *
 * Strategy:
 *  - If AA_TOKEN is set in .env → use it directly (SSO tenants / Google login)
 *  - Otherwise → attempt username+password API login (non-SSO tenants)
 *
 * For SSO-only tenants (community.cloud.automationanywhere.digital):
 *   1. Log in via browser (Google SSO)
 *   2. Open DevTools → Network tab → click any API call
 *   3. Copy the value of 'X-Authorization' request header
 *   4. Paste it as AA_TOKEN in your .env file
 */

const https = require('https');

/**
 * Attempts username/password auth via raw https (not Playwright request context)
 * to avoid Playwright's internal network stack being blocked by firewall/AV.
 * @param {string} username
 * @param {string} password
 * @returns {Promise<string>} token
 */
function rawHttpsLogin(username, password) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ username, password, multipleLogin: true });
    const hostname = 'community.cloud.automationanywhere.digital';

    const options = {
      hostname,
      path: '/v3/auth/authentication',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
      timeout: 15000,
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        if (res.statusCode === 200) {
          try {
            const parsed = JSON.parse(data);
            if (parsed.token) return resolve(parsed.token);
          } catch (_) {}
        }
        reject(new Error(
          `API login failed [${res.statusCode}]: ${data.substring(0, 300)}\n\n` +
          `Your tenant may use SSO (Google login). In that case:\n` +
          `  1. Log in via browser\n` +
          `  2. Open F12 → Network → copy 'X-Authorization' from any request header\n` +
          `  3. Add it to .env as: AA_TOKEN=<paste-token-here>`
        ));
      });
    });

    req.on('error', (e) => reject(new Error(`Network error during login: ${e.message}`)));
    req.on('timeout', () => { req.destroy(); reject(new Error('Login request timed out')); });
    req.write(body);
    req.end();
  });
}

/**
 * Resolves the auth token — from env (SSO) or via API login (non-SSO).
 * @returns {Promise<string>} Auth token
 */
async function login() {
  // SSO path: token already available from browser session
  if (process.env.AA_TOKEN && process.env.AA_TOKEN.trim().length > 10) {
    console.log('[Auth] Using AA_TOKEN from .env (SSO session token)');
    return process.env.AA_TOKEN.trim();
  }

  // Non-SSO path: username + password login via API
  const username = process.env.AA_USERNAME;
  const password = process.env.AA_PASSWORD;

  if (!username || !password) {
    throw new Error('AA_USERNAME and AA_PASSWORD must be set in .env');
  }

  console.log('[Auth] Attempting API login for:', username);
  return await rawHttpsLogin(username, password);
}

/**
 * Returns the standard auth headers for subsequent API calls.
 * @param {string} token
 * @returns {Record<string, string>}
 */
function getAuthHeaders(token) {
  return {
    'X-Authorization': token,
    'Content-Type': 'application/json',
  };
}

module.exports = { login, getAuthHeaders };
