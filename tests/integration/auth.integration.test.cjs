const request = require('supertest');

let app;

beforeAll(async () => {
  const appMod = await import('../../app.js');
  app = appMod.default;

  const helper = await import('../helpers/authTestUser.helper.js');
  await helper.createAuthIntegrationUser();
});

afterAll(async () => {
  const helper = await import('../helpers/authTestUser.helper.js');
  await helper.deleteAuthIntegrationUser();

  const db = await import('../../config/dbConnections.js');
  await db.closePool();
});

describe('Auth Integration Test - Login API', () => {

  it('should login successfully with valid credentials', async () => {
    const res = await request(app)
      .post('/api/Service/dashLogin')
      .send({
        user: 'auth_test_user',
        password: 'Test@123'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('should fail login for invalid password', async () => {
    const res = await request(app)
      .post('/api/Service/dashLogin')
      .send({
        user: 'auth_test_user',
        password: 'WrongPass'
      });

    expect(res.statusCode).toBe(401);
  });

});
