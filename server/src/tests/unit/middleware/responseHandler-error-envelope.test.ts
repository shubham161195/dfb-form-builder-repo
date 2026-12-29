import { responseHandler } from '@middleware/responseHandler';

describe('ResponseHandler error envelope', () => {
  it('sendBadRequest returns standard error fields', () => {
    const req: any = { path: '/api/x', requestId: 'abc' };
    const res: any = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
    responseHandler.sendBadRequest(req, res, 'nope');
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: 400,
        errorCode: 'BAD_REQUEST',
        message: 'nope',
        requestId: 'abc',
        path: '/api/x',
        timestamp: expect.any(String),
      })
    );
  });
});
