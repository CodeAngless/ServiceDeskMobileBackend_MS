const request = require('supertest');

let app;
let getTicketsByTechnicianServiceMock;

// ✅ ESM-safe mock (CRITICAL)
beforeAll(async () => {
  getTicketsByTechnicianServiceMock = jest.fn();

  await jest.unstable_mockModule(
    '../../services/ticket.service.js',
    () => ({
      getTicketsByTechnicianService: getTicketsByTechnicianServiceMock,
    })
  );

  // ⬇️ IMPORT AFTER MOCKING
  const appMod = await import('../../app.js');
  app = appMod.default;
});

afterEach(() => {
  jest.clearAllMocks();
});

describe('Functional Test - Get Tickets Technician Wise', () => {

  it('should return tickets with pagination defaults', async () => {
    getTicketsByTechnicianServiceMock.mockResolvedValue({
      total: 2,
      data: [
        { ticketId: 1, technician: 'John' },
        { ticketId: 2, technician: 'John' },
      ],
    });

    const res = await request(app)
      .post('/api/Service/technician-wise')
      .send({ technician: 'Shishir Singh' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.total).toBe(2);
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(10);
    expect(res.body.data.length).toBe(2);

    expect(getTicketsByTechnicianServiceMock).toHaveBeenCalledWith({
      technician: 'Shishir Singh',
      page: 1,
      limit: 10,
    });
  });

  it('should return empty list when no tickets found', async () => {
    getTicketsByTechnicianServiceMock.mockResolvedValue({
      total: 0,
      data: [],
    });

    const res = await request(app)
      .post('/api/Service/technician-wise?page=2&limit=5')
      .send({ technician: 'Mike' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.total).toBe(0);
    expect(res.body.page).toBe(2);
    expect(res.body.limit).toBe(5);
    expect(res.body.data).toEqual([]);
    expect(res.body.message).toBe('No ticket found');
  });

  it('should handle service error and return 500', async () => {
    getTicketsByTechnicianServiceMock.mockRejectedValue(
      new Error('DB failure')
    );

    const res = await request(app)
      .post('/api/Service/technician-wise')
      .send({ technician: 'John' });

    expect(res.statusCode).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Internal server error');
  });

});
