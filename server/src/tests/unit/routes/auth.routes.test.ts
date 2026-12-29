import express from 'express';
import request from 'supertest';

jest.mock('@controllers/auth.controller', () => ({
  __esModule: true,
  default: {
    login: jest.fn(),
    refreshToken: jest.fn(),
    verifyToken: jest.fn(),
    logout: jest.fn(),
    changePassword: jest.fn(),
    refreshTokenWithRotation: jest.fn(),
  },
}));

jest.mock('@middleware/auth.middleware', () => ({
  authenticate: (_req: unknown, _res: unknown, next: () => void) => next(),
}));

jest.mock('@middleware/validateRequest', () => ({
  validateRequest: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

import router from '@routes/auth.routes';
import authController from '@controllers/auth.controller';
import {
  buildEncryptedLoginBody,
  buildEncryptedRequestBody,
} from '../../helpers/custom-crypto.helper';

describe('Auth routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/auth', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: any) => res.status(200).json({ success: true });

  it('POST /login should call login', async () => {
    (authController.login as jest.Mock).mockImplementation(ok);
    await request(app)
      .post('/auth/login')
      .send(buildEncryptedLoginBody('a@b.com', 'pass'));
    expect(authController.login).toHaveBeenCalled();
  });

  it('POST /refresh-token should call refreshToken', async () => {
    (authController.refreshToken as jest.Mock).mockImplementation(ok);
    await request(app)
      .post('/auth/refresh-token')
      .send(buildEncryptedRequestBody({ refreshToken: 'token' }));
    expect(authController.refreshToken).toHaveBeenCalled();
  });

  it('POST /verify-token should call verifyToken', async () => {
    (authController.verifyToken as jest.Mock).mockImplementation(ok);
    await request(app)
      .post('/auth/verify-token')
      .send(buildEncryptedRequestBody({ token: 'token' }));
    expect(authController.verifyToken).toHaveBeenCalled();
  });

  it('POST /logout should call logout', async () => {
    (authController.logout as jest.Mock).mockImplementation(ok);
    await request(app).post('/auth/logout').send(buildEncryptedRequestBody({}));
    expect(authController.logout).toHaveBeenCalled();
  });

  it('POST /change-password should call changePassword', async () => {
    (authController.changePassword as jest.Mock).mockImplementation(ok);
    await request(app)
      .post('/auth/change-password')
      .send(
        buildEncryptedRequestBody({
          currentPassword: 'OldPass1',
          newPassword: 'NewPass1',
          confirmPassword: 'NewPass1',
        })
      );
    expect(authController.changePassword).toHaveBeenCalled();
  });
});
