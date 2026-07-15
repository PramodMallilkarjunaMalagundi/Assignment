# Automation Anywhere — API & UI Automation Assignment

## Framework & Tools

| Tool | Purpose |
|---|---|
| [Playwright](https://playwright.dev/) | Test runner for both UI and API automation |
| JavaScript (ES2022) | Language (no TypeScript compilation needed) |
| dotenv | Environment variable management |
| HTML Reporter | Built-in Playwright test reports |

---

## Project Structure

```
Assignment/
├── services/
│   ├── authService.js              # Auth API service (login, token)
│   └── learningInstanceService.js  # Learning Instance API CRUD service
├── tests/
│   └── usecase2/
│       └── learningInstance.spec.js # Use Case 2 — all 7 test cases
├── utils/
│   └── apiHelpers.js               # Shared helpers (timing, schema checks)
├── .env                            # Your credentials (DO NOT commit)
├── .env.example                    # Template for environment variables
├── .gitignore                      # Excludes .env and node_modules
├── package.json
├── playwright.config.js
└── README.md
```

---

## Setup Instructions

### 1. Install Node.js
Download and install from [https://nodejs.org](https://nodejs.org) (LTS version recommended).

### 2. Clone the repository
```bash
git clone <your-repo-url>
cd Assignment
```

### 3. Install dependencies
```bash
npm install
npx playwright install
```

### 4. Configure environment variables
Copy `.env.example` to `.env` and fill in your credentials:
```
AA_BASE_URL=https://community.cloud.automationanywhere.digital
AA_USERNAME=your_email@example.com
AA_PASSWORD=your_password_here
```

> ⚠️ Never commit your `.env` file. It is already listed in `.gitignore`.

---

## Running the Tests

### Run Use Case 2 (API Tests only)
```bash
npm run test:uc2
```

### Run all tests
```bash
npm test
```

### View HTML Report
```bash
npm run test:report
```

---

## Test Cases — Use Case 2

| TC | Name | What It Validates |
|---|---|---|
| TC-001 | Auth — Valid Credentials | Status 200, token present, response < 5s |
| TC-002 | Auth — Invalid Credentials | Status 400/401/403, error message |
| TC-003 | List Learning Instances | Status 200, list + page schema |
| TC-004 | Create Learning Instance (Invoice) | Status 200/201, field values, ID captured |
| TC-005 | Fetch Instance by ID | Status 200, ID + name match |
| TC-006 | Instance Appears in List | Created instance found in list |
| TC-007 | Delete Instance + Confirm Gone | Status 200/204, GET returns 404 |

---

## Environment / Configuration Notes

- The `.env` file is loaded automatically via `dotenv` in `playwright.config.js`.
- Tests run sequentially within the `usecase2` suite to share state (token, instance ID).
- `beforeAll` handles authentication; `afterAll` handles teardown (delete instance).
- If TC-004 fails, TC-005, TC-006, and TC-007 will skip gracefully with clear messages.
- Response times are logged to console for observability.
