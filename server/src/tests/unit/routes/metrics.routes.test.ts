import express from 'express';
import request from 'supertest';

import router from '@routes/metrics.routes';

jest.mock('@application/config/metrics', () => ({
  register: {
    contentType: 'text/plain',
    metrics: jest.fn().mockResolvedValue('# metrics output'),
  },
}));

describe('Metrics routes', () => {
  const app = express();
  app.use('/metrics', router);

  it('GET / should return prometheus metrics', async () => {
    const response = await request(app).get('/metrics/');
    expect(response.status).toBe(200);
    expect(response.text).toContain('metrics output');
  });
});
