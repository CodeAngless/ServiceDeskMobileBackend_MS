# CLAUDE.md — Service Desk Mobile App API

## Project Purpose

Node.js REST API backend for an enterprise IT **Service Desk management system** (Hitachi Systems). Handles ticket management, user authentication, license management, and audit logging. Designed primarily for mobile-first consumption.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Express.js 4.18.2 |
| Module system | ES Modules (`"type": "module"`) |
| Database | Microsoft SQL Server (mssql 10.0.2) |
| Auth | JWT (jsonwebtoken 9.0.2) |
| Password/Encryption | bcrypt 5.1.1 + AES-256-CBC (crypto + aes-js) |
| Validation | express-validator 7.0.1 |
| Rate Limiting | express-rate-limit 8.2.1 |
| Logging | Winston 3.19.0 (partially used) |
| API Docs | Swagger (swagger-jsdoc + swagger-ui-express) |
| Dev server | Nodemon 3.1.0 |
| Testing | Jest 30.2.0 + Supertest 7.2.2 |
| Env | dotenv 16.4.5 |

---

## Directory Structure

```
MobileApp/
├── index.js                  # Entry point — waits for DB then starts server on :3000
├── app.js                    # Express setup — middleware, routes, error handler
├── swaggerDocs.js            # OpenAPI spec generator
├── config/
│   ├── dbConnections.js      # MSSQL connection pool (poolPromise)
│   └── swaggerConfig.js      # Swagger options
├── routes/
│   └── routes.js             # All API routes mounted here
├── controllers/
│   ├── auth.controller.js    # Login handler (current pattern)
│   ├── ticket.controller.js  # Ticket operations
│   ├── license.controller.js # License management
│   ├── log.controller.js     # Audit logging
│   └── dashLoginController.js # LEGACY — mixed patterns, being phased out
├── services/
│   ├── auth.service.js       # Auth business logic
│   ├── user.service.js       # User queries & validation
│   ├── token.service.js      # JWT generate/verify
│   ├── crypto.service.js     # AES-256 encrypt/decrypt
│   ├── ticket.service.js     # Ticket operations
│   ├── license.service.js    # License encrypt/parse
│   └── log.service.js        # Audit logging
├── db/
│   ├── user.db.js            # User queries (SD_User_Master)
│   └── ticket.repository.js  # Ticket queries with pagination
├── repositories/
│   └── user.repository.js    # Maps db layer to service interface
├── middleware/
│   ├── auth.middleware.js     # JWT Bearer token validation
│   ├── rateLimit.middleware.js# 10 req/15min on login endpoint
│   ├── source.middleware.js   # x-client-source header check
│   ├── ticket.validation.js   # Ticket request validation
│   └── error.middleware.js    # Central error handler
├── commonHelpers/
│   ├── auth.validator.js      # express-validator rules for login
│   ├── token.js               # Token generation helpers
│   └── validations.js         # General validation rules
├── utils/
│   └── ApiError.js            # Custom error class
├── tests/
│   ├── smoke/                 # Health checks
│   ├── functional/            # Feature-level tests (auth, tickets)
│   ├── integration/           # Full DB integration tests
│   ├── helpers/               # Test user creation/cleanup
│   ├── setup.cjs              # Jest setup
│   └── sanity.test.cjs        # Jest verification
├── Certs/                     # SSL/TLS certificates
├── jest.config.cjs            # Jest config (CJS for compatibility)
├── .env                       # Environment variables (not committed)
└── .env.test                  # Test environment variables
```

---

## Running the Project

```bash
npm install          # Install dependencies
npm start            # Dev server (nodemon, auto-reload) on localhost:3000
node index.js        # Production start
```

**Startup sequence:**
1. Load `.env`
2. Initialize MSSQL connection pool (`poolPromise`)
3. Await DB connection — exit with code 1 on failure
4. Listen on `127.0.0.1:3000`

**Health check:**
```bash
curl http://localhost:3000/api/Service/health
# {"status":"OK"}
```

---

## Environment Variables (`.env`)

```
# Database
DB_HOST=10.83.135.15
DB_USER=sa
DB_PASSWORD=Kaseya@123
DB_NAME=Psubscriber
DB_PORT=1433            # optional

# JWT
ACCESS_TOKEN_SECRET=add_strong_secret_key
ACCESS_TOKEN_EXPIRY='12h'
REF_TOKEN_SECRET=add_strong_secret_key
REF_TOKEN_EXPIRY='12h'

# AES-256 Encryption
DIGEST=sha1
ALGORITHM=aes-256-cbc
INPUTENCODING=utf16le
OUTPUTENCODING=base64
SECRET="#PCVISOR@DEVELOPER#"
SECRETLIC="#PCVisor@HitachiEncryptor#"
```

---

## API Endpoints

All routes are prefixed with `/api/Service/`.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | — | Health check |
| GET | `/api-docs` | — | Swagger UI |
| POST | `/dashLogin` | — | Login, returns JWT |
| POST | `/createUser` | JWT | Create user |
| GET | `/getOrganization` | — | List organizations |
| GET | `/getAllLocation` | — | List locations |
| GET | `/getAllDepartments` | — | List departments |
| POST | `/creatTicket` | — | Create ticket |
| POST | `/findTicketById` | — | Find ticket by ID |
| POST | `/technician-wise` | — | Tickets by technician (paginated) |
| POST | `/getFirstCategoryList` | — | Category level 1 dropdown |
| POST | `/getSecondCategoryList` | — | Category level 2 dropdown |
| GET | `/getDynamicFieldsFromDb` | — | Dynamic form fields |
| GET | `/schema/:orgId` | — | Form schema by org |
| POST | `/getRequestType` | — | Request types |
| POST | `/license` | JWT + source | Create license |
| GET | `/licenses` | JWT | Get all licenses |
| GET | `/logs` | JWT | Audit logs |

---

## Authentication Flow

1. `POST /dashLogin` with `{ user, password }`
2. Look up user in `SD_User_Master` by login name
3. Encrypt input password with AES-256-CBC
4. Compare against stored encrypted password
5. On match: generate JWT access token (12h expiry)
6. Return token + user info (UserID, role, org, MFA status)

Middleware `auth.middleware.js` validates `Authorization: Bearer <token>` on protected routes.

---

## Database

**Driver**: `mssql` with connection pool (`config/dbConnections.js`)
**Server**: SQL Server 2019+ (`trustServerCertificate: true` for dev)

Key tables:
- `SD_User_Master` — users
- `SD_OrgMaster` — organizations
- `SDIncident` / `vSDTicket` — tickets
- `DynamicCreateTicketFormSchema` — dynamic form config
- `AMS_ClientLicense` — licenses
- `API_Logs` — audit trail

Key stored procedures:
- `SD_spSDIncident` — create/update ticket
- `sp_GetFormSchemaByOrgId` — form schema
- `ALM_spLicenceMaster` — license ops
- `SD_spSeverityOnCat` — category severity

---

## Testing

Tests live in `tests/` and use `.cjs` extension for Jest/ESM compatibility.

```bash
npm test                  # All tests
npm run test:smoke        # Health checks only
npm run test:functional   # Feature tests (auth, tickets)
npm run test:integration  # Full integration tests with real DB
npm run test:all          # All suites sequentially
```

Test credentials (`.env.test`):
```
TEST_USER_USERNAME=sksak
TEST_USER_PASSWORD=Hitachi@123
```

All test suites call `closePool()` in `afterAll` to avoid Jest hanging on open DB connections.

---

## Architecture Pattern

```
Route → Middleware → Controller → Service → Repository/DB → MSSQL
```

- **Controllers**: Handle HTTP req/res, delegate to services
- **Services**: Business logic, orchestration
- **Repositories / db/**: Raw SQL queries, parameterized
- **Middleware**: Auth, rate limiting, validation, error handling

---

## Known Technical Debt

- `dashLoginController.js` — legacy file mixing callback and async patterns; SQL injection risks via template literals. Being migrated to the service pattern.
- Some raw SQL string interpolation in older endpoints (e.g., `findTicketById`).
- Winston logging configured but underutilized — most logging goes to `console`.
- No TypeScript; runtime type errors possible.
- Test credentials hardcoded in `.env.test` — fine for dev, not for CI secrets management.
