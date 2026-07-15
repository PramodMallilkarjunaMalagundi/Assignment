// @ts-check
require('dotenv').config();
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 60000,
  retries: 1,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: process.env.AA_BASE_URL,
    // NOTE: Do NOT set global extraHTTPHeaders here —
    // AA's auth middleware intercepts requests with Content-Type
    // before they reach the authentication endpoint.
  },
  projects: [
    {
      name: 'API Tests - Use Case 2',
      testMatch: '**/usecase2/**/*.spec.js',
    },
  ],
});
