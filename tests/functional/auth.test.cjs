const request = require('supertest');

let app;

beforeAll(async () => {
  const mod = await import('../../app.js');
  app = mod.default;
  const dbMod = await import('../../config/dbConnections.js');
  closePool = dbMod.closePool;
});

afterAll(async () => {
  if (closePool) {
    await closePool();
  }
});

describe('Functional Test - Login API', () => {

  it('should fail when payload is missing', async () => {
    const res = await request(app)
      .post('/api/Service/dashLogin')
      .send({});

    expect(res.statusCode).toBe(401);
  });

  it('should fail with invalid credentials', async () => {
    const res = await request(app)
      .post('/api/Service/dashLogin')
      .send({
        user: 'wrong',
        password: 'wrong'
      });

    expect(res.statusCode).toBe(401);
  });

  it('should login successfully with valid credentials', async () => {
    const res = await request(app)
      .post('/api/Service/dashLogin')
      .send({
        user: 'sksak',
        password: 'Hitachi@123'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.access_token).toBeDefined();
  });

});
