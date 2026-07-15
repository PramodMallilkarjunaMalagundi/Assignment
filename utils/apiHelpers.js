/**
 * apiHelpers.js - Shared utility functions for API test assertions
 */

/**
 * Measures the time taken by an async API call.
 * @param {() => Promise<import('@playwright/test').APIResponse>} fn - Async function returning a Playwright APIResponse
 * @returns {Promise<{ response: import('@playwright/test').APIResponse, durationMs: number }>}
 */
async function measureResponseTime(fn) {
  const start = Date.now();
  const response = await fn();
  const durationMs = Date.now() - start;
  return { response, durationMs };
}

/**
 * Asserts that all required keys exist and are not null/undefined in a given object.
 * @param {Record<string, any>} obj - The response body object
 * @param {string[]} requiredKeys - List of keys that must be present
 * @throws Will throw descriptive error if any key is missing or null
 */
function assertSchema(obj, requiredKeys) {
  for (const key of requiredKeys) {
    if (obj[key] === undefined) {
      throw new Error(`Schema assertion failed: key "${key}" is missing from response`);
    }
    if (obj[key] === null) {
      throw new Error(`Schema assertion failed: key "${key}" is null in response`);
    }
  }
}

/**
 * Generates a unique name with a timestamp suffix.
 * @param {string} prefix
 * @returns {string}
 */
function generateUniqueName(prefix = 'AutoTest') {
  return `${prefix}_${Date.now()}`;
}

module.exports = { measureResponseTime, assertSchema, generateUniqueName };
