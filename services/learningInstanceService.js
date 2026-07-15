/**
 * LearningInstanceService - Wraps all Learning Instance API calls
 * Base endpoint: /v4/mlclassification/learninginstances
 */

const BASE_PATH = '/v4/mlclassification/learninginstances';

/**
 * Lists all Learning Instances.
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {Record<string, string>} headers
 * @returns {Promise<import('@playwright/test').APIResponse>}
 */
async function list(request, headers) {
  return await request.get(BASE_PATH, { headers });
}

/**
 * Creates a new Learning Instance.
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {Record<string, string>} headers
 * @param {{ name: string, documentType: string, description?: string }} payload
 * @returns {Promise<import('@playwright/test').APIResponse>}
 */
async function create(request, headers, payload) {
  return await request.post(BASE_PATH, {
    headers,
    data: payload,
  });
}

/**
 * Fetches a single Learning Instance by ID.
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {Record<string, string>} headers
 * @param {string|number} id
 * @returns {Promise<import('@playwright/test').APIResponse>}
 */
async function getById(request, headers, id) {
  return await request.get(`${BASE_PATH}/${id}`, { headers });
}

/**
 * Deletes a Learning Instance by ID.
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {Record<string, string>} headers
 * @param {string|number} id
 * @returns {Promise<import('@playwright/test').APIResponse>}
 */
async function remove(request, headers, id) {
  return await request.delete(`${BASE_PATH}/${id}`, { headers });
}

module.exports = { list, create, getById, remove };
