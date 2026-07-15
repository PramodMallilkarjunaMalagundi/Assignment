// @ts-check
require('dotenv').config();
const { test, expect } = require('@playwright/test');
const { login, getAuthHeaders } = require('../../services/authService');
const { list, create, getById, remove } = require('../../services/learningInstanceService');
const { measureResponseTime, assertSchema, generateUniqueName } = require('../../utils/apiHelpers');

// ─── Shared state across the test suite ───────────────────────────────────────
let authToken = '';
let authHeaders = {};
let createdInstanceId = null;
let createdInstanceName = '';

// ─────────────────────────────────────────────────────────────────────────────
test.describe('Use Case 2: Learning Instance API Flow', () => {

  // ── Setup: authenticate once before all tests ──────────────────────────────
  // login() uses AA_TOKEN from .env if set (SSO tenants), otherwise API login
  test.beforeAll(async () => {
    authToken = await login();
    authHeaders = getAuthHeaders(authToken);
    console.log('[beforeAll] Auth token acquired successfully');
  });

  // ── Teardown: delete the created instance after all tests ──────────────────
  test.afterAll(async ({ request }) => {
    if (createdInstanceId) {
      const res = await remove(request, authHeaders, createdInstanceId);
      console.log(`[Teardown] Deleted instance ${createdInstanceId} — Status: ${res.status()}`);
    }
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TC-001: Authentication — Validate auth token is present and well-formed
  // ───────────────────────────────────────────────────────────────────────────
  test('TC-001: Authentication — valid token should be present and non-empty', async () => {
    // Token was resolved in beforeAll via login() — supports SSO token or API login
    expect(authToken, 'Auth token should be defined').toBeTruthy();
    expect(typeof authToken, 'Auth token should be a string').toBe('string');
    expect(authToken.length, 'Auth token should be non-empty').toBeGreaterThan(10);

    // Assert auth headers are correctly structured
    expect(authHeaders['X-Authorization'], 'X-Authorization header should match token').toBe(authToken);
    expect(authHeaders['Content-Type'], 'Content-Type header should be set').toBe('application/json');

    console.log(`[TC-001] ✅ Auth token acquired — length: ${authToken.length} chars`);
    console.log(`[TC-001] Token preview: ${authToken.substring(0, 30)}...`);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TC-002: Authentication — Invalid token should be rejected by protected endpoint
  // ───────────────────────────────────────────────────────────────────────────
  test('TC-002: Authentication — invalid token should be rejected by the API', async ({ request }) => {
    const invalidHeaders = {
      'X-Authorization': 'invalid_token_abc123xyz_bad',
      'Content-Type': 'application/json',
    };

    const { response, durationMs } = await measureResponseTime(() =>
      list(request, invalidHeaders)
    );

    // Assert non-200 status — API should reject invalid token
    console.log(`[TC-002] Invalid token response: ${response.status()}, time: ${durationMs}ms`);
    expect(
      [400, 401, 403].includes(response.status()),
      `Expected 400/401/403 for invalid token but got ${response.status()}`
    ).toBeTruthy();

    // Assert error message in body
    const body = await response.json();
    expect(body, 'Error response body should exist').toBeTruthy();
    const hasErrorField = body.message || body.error || body.errorMessage || body.code;
    expect(hasErrorField, 'Response should contain an error field').toBeTruthy();

    console.log(`[TC-002] ✅ Invalid token correctly rejected — error: ${body.message || body.code}`);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TC-003: List Learning Instances — Valid response with correct schema
  // ───────────────────────────────────────────────────────────────────────────
  test('TC-003: List Learning Instances — should return 200 with list and page schema', async ({ request }) => {
    const { response, durationMs } = await measureResponseTime(() =>
      list(request, authHeaders)
    );

    // Assert status
    expect(response.status(), 'Status should be 200').toBe(200);

    // Assert response time
    console.log(`[TC-003] List response time: ${durationMs}ms`);
    expect(durationMs, 'Response time should be under 5000ms').toBeLessThan(5000);

    // Assert body schema
    const body = await response.json();
    expect(body, 'Response body should exist').toBeTruthy();
    assertSchema(body, ['list', 'page']);

    expect(Array.isArray(body.list), 'list should be an array').toBeTruthy();
    expect(typeof body.page, 'page should be an object').toBe('object');

    // Assert each item in list has required fields
    if (body.list.length > 0) {
      const sample = body.list[0];
      assertSchema(sample, ['id', 'name']);
      console.log(`[TC-003] Found ${body.list.length} existing learning instance(s)`);
    } else {
      console.log('[TC-003] No existing learning instances found (empty list is valid)');
    }

    console.log(`[TC-003] ✅ List Learning Instances validated successfully`);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TC-004: Create Learning Instance — Invoice document type
  // ───────────────────────────────────────────────────────────────────────────
  test('TC-004: Create Learning Instance — should create instance with INVOICE document type', async ({ request }) => {
    createdInstanceName = generateUniqueName('AutoTest_Invoice');

    const payload = {
      name: createdInstanceName,
      documentType: 'INVOICE',
      description: 'Automated test instance created by Playwright',
    };

    const { response, durationMs } = await measureResponseTime(() =>
      create(request, authHeaders, payload)
    );

    // Assert status (201 Created or 200 OK)
    console.log(`[TC-004] Create response status: ${response.status()}, time: ${durationMs}ms`);
    expect(
      [200, 201].includes(response.status()),
      `Expected 200 or 201 but got ${response.status()}`
    ).toBeTruthy();

    // Assert response time
    expect(durationMs, 'Response time should be under 5000ms').toBeLessThan(5000);

    // Assert response body schema
    const body = await response.json();
    expect(body, 'Response body should exist').toBeTruthy();
    assertSchema(body, ['id', 'name']);

    // Assert field-level values
    expect(body.name, 'Name should match the request').toBe(createdInstanceName);

    // Capture ID for subsequent tests
    createdInstanceId = body.id;
    expect(createdInstanceId, 'Created instance ID should be present').toBeTruthy();

    console.log(`[TC-004] ✅ Learning Instance created — ID: ${createdInstanceId}, Name: ${createdInstanceName}`);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TC-005: Fetch Created Instance by ID — Validate field-level accuracy
  // ───────────────────────────────────────────────────────────────────────────
  test('TC-005: Fetch Learning Instance by ID — should return correct instance details', async ({ request }) => {
    expect(createdInstanceId, 'TC-004 must pass first to have an instance ID').toBeTruthy();

    const { response, durationMs } = await measureResponseTime(() =>
      getById(request, authHeaders, createdInstanceId)
    );

    // Assert status
    expect(response.status(), 'Status should be 200').toBe(200);

    // Assert response time
    console.log(`[TC-005] GetById response time: ${durationMs}ms`);
    expect(durationMs, 'Response time should be under 3000ms').toBeLessThan(3000);

    // Assert body schema
    const body = await response.json();
    expect(body, 'Response body should exist').toBeTruthy();
    assertSchema(body, ['id', 'name']);

    // Assert field-level values
    expect(String(body.id), 'ID should match the created instance ID').toBe(String(createdInstanceId));
    expect(body.name, 'Name should match the created instance name').toBe(createdInstanceName);

    console.log(`[TC-005] ✅ Instance details validated — ID: ${body.id}, Name: ${body.name}`);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TC-006: Verify Created Instance Appears in List
  // ───────────────────────────────────────────────────────────────────────────
  test('TC-006: List Learning Instances — created instance should appear in list', async ({ request }) => {
    expect(createdInstanceId, 'TC-004 must pass first to have an instance ID').toBeTruthy();

    const { response, durationMs } = await measureResponseTime(() =>
      list(request, authHeaders)
    );

    expect(response.status(), 'Status should be 200').toBe(200);

    console.log(`[TC-006] List response time: ${durationMs}ms`);

    const body = await response.json();
    expect(body.list, 'List should be an array').toBeTruthy();
    expect(Array.isArray(body.list), 'list field should be an array').toBeTruthy();

    // Find the created instance in the list
    const found = body.list.find(
      (item) => String(item.id) === String(createdInstanceId)
    );

    expect(found, `Created instance (ID: ${createdInstanceId}) should appear in the list`).toBeTruthy();
    expect(found.name, 'Instance name in list should match').toBe(createdInstanceName);

    console.log(`[TC-006] ✅ Instance found in list — ID: ${found.id}, Name: ${found.name}`);
  });

  // ───────────────────────────────────────────────────────────────────────────
  // TC-007: Delete Learning Instance — Cleanup and confirm deletion
  // ───────────────────────────────────────────────────────────────────────────
  test('TC-007: Delete Learning Instance — should delete and confirm instance is gone', async ({ request }) => {
    expect(createdInstanceId, 'TC-004 must pass first to have an instance ID').toBeTruthy();

    // Delete the instance
    const { response: deleteResponse, durationMs } = await measureResponseTime(() =>
      remove(request, authHeaders, createdInstanceId)
    );

    console.log(`[TC-007] Delete response status: ${deleteResponse.status()}, time: ${durationMs}ms`);
    expect(
      [200, 204].includes(deleteResponse.status()),
      `Expected 200 or 204 but got ${deleteResponse.status()}`
    ).toBeTruthy();

    // Confirm it no longer exists — fetch by ID should return 404
    const getResponse = await getById(request, authHeaders, createdInstanceId);

    expect(
      [404, 400].includes(getResponse.status()),
      `Expected 404 or 400 after deletion but got ${getResponse.status()}`
    ).toBeTruthy();

    // Reset the ID so afterAll teardown skips it
    createdInstanceId = null;

    console.log(`[TC-007] ✅ Instance deleted and confirmed gone`);
  });

});
