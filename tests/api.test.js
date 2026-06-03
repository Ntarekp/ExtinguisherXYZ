/**
 * REST API integration tests (Jest + Supertest).
 * Requires PostgreSQL with migrations applied (npm run migrate && npm run seed).
 * Skips authenticated suites when DB or login is unavailable.
 */
const request = require('supertest');
const app = require('../app');
const sequelize = require('../config/database');

const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || 'kpntare@gmail.com';
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || 'Admin@1234';

let dbReady = false;
let authToken = null;

beforeAll(async () => {
  try {
    await sequelize.authenticate();
    dbReady = true;
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    if (login.status === 200 && login.body.data?.token) {
      authToken = login.body.data.token;
    }
  } catch (err) {
    console.warn(`[api.test] Database unavailable — skipping DB tests: ${err.message}`);
  }
});

afterAll(async () => {
  try {
    await sequelize.close();
  } catch {
    /* ignore */
  }
});

const bearer = () => ({ Authorization: `Bearer ${authToken}` });

describe('Public endpoints', () => {
  test('GET /health returns 200', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('GET /api-docs.json serves OpenAPI spec', async () => {
    const res = await request(app).get('/api-docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.0');
    expect(res.body.info.title).toMatch(/TWZ/i);
  });

  test('POST /api/v1/auth/login rejects invalid credentials', async () => {
    if (!dbReady) return;
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@example.com', password: 'WrongPass1' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});

describe('Authenticated REST API', () => {
  const skipUnlessReady = () => {
    if (!dbReady || !authToken) {
      console.warn('[api.test] Skipping — run migrate/seed and ensure admin login works.');
      return true;
    }
    return false;
  };

  test('GET /api/v1/auth/me returns current user', async () => {
    if (skipUnlessReady()) return;
    const res = await request(app).get('/api/v1/auth/me').set(bearer());
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe(ADMIN_EMAIL);
    expect(res.body.data.role).toBe('admin');
  });

  test('GET /api/v1/extinguishers lists inventory', async () => {
    if (skipUnlessReady()) return;
    const res = await request(app).get('/api/v1/extinguishers').set(bearer()).query({ limit: 5 });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.extinguishers)).toBe(true);
  });

  test('GET /api/v1/reports/inventory returns live stock metrics', async () => {
    if (skipUnlessReady()) return;
    const res = await request(app).get('/api/v1/reports/inventory').set(bearer());
    expect(res.status).toBe(200);
    expect(res.body.data.inventory).toBeDefined();
    expect(res.body.data.totalInStock).toBeDefined();
  });

  test('GET /api/v1/reports/inspections returns inspection status report', async () => {
    if (skipUnlessReady()) return;
    const res = await request(app).get('/api/v1/reports/inspections').set(bearer());
    expect(res.status).toBe(200);
    expect(res.body.data.inspections).toBeDefined();
  });

  test('GET /api/v1/reports/extinguishers returns asset report', async () => {
    if (skipUnlessReady()) return;
    const res = await request(app).get('/api/v1/reports/extinguishers').set(bearer());
    expect(res.status).toBe(200);
    expect(res.body.data.summary).toBeDefined();
  });

  test('GET /api/v1/reports/maintenance returns maintenance history report', async () => {
    if (skipUnlessReady()) return;
    const res = await request(app).get('/api/v1/reports/maintenance').set(bearer());
    expect(res.status).toBe(200);
    expect(res.body.data.summary).toBeDefined();
    expect(Array.isArray(res.body.data.history)).toBe(true);
  });

  test('GET /api/v1/reports/compliance/export?format=csv downloads CSV', async () => {
    if (skipUnlessReady()) return;
    const res = await request(app)
      .get('/api/v1/reports/compliance/export')
      .set(bearer())
      .query({ format: 'csv' });
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/i);
    expect(res.text).toContain('Building');
  });

  test('GET /api/v1/extinguishers/export?format=csv downloads inventory CSV', async () => {
    if (skipUnlessReady()) return;
    const res = await request(app)
      .get('/api/v1/extinguishers/export')
      .set(bearer())
      .query({ format: 'csv' });
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/i);
    expect(res.text).toContain('Serial');
  });

  test('GET /api/v1/reports/inventory/export?format=csv downloads inventory report CSV', async () => {
    if (skipUnlessReady()) return;
    const res = await request(app)
      .get('/api/v1/reports/inventory/export')
      .set(bearer())
      .query({ format: 'csv' });
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/i);
    expect(res.text).toContain('Metric');
  });

  test('protected route rejects missing token', async () => {
    const res = await request(app).get('/api/v1/users');
    expect(res.status).toBe(401);
  });
});
