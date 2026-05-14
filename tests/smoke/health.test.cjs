const request = require('supertest');

let app;

beforeAll(async () => {
  const mod = await import('../../app.js');
  app = mod.default;
});

describe('Smoke Test - Health API', () => {
  it('should return 200 OK', async () => {
    const res = await request(app).get('/api/Service/health');

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('OK');
  });
});
