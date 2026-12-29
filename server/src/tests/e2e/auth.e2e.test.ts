/**
 * End-to-End Tests for Authentication API Endpoints
 * Tests complete API workflows with real HTTP requests
 */

import { Application } from 'express';
import request from 'supertest';

import { createApp } from '../../app';
import { sequelize } from '../../application/config/database';
import UserMaster from '../../application/models/user-master.model';
import { config } from '../../config';
import { createTestUser, cleanupDatabase } from '../helpers/test-helpers';
import {
  buildEncryptedLoginBody,
  buildEncryptedRequestBody,
  decryptEncryptedResponseBody,
} from '../helpers/custom-crypto.helper';

describe('Auth API E2E Tests', () => {
  let app: Application;
  let testUser: UserMaster;
  let accessToken: string;
  let refreshToken: string;

  // Setup: Create app and database connection
  beforeAll(async () => {
    // Create app instance
    app = await createApp();

    // Sync database (create tables)
    await sequelize.sync({ force: true });
  });

  // Cleanup after each test
  afterEach(async () => {
    await cleanupDatabase();
  });

  // Teardown: Close database connection
  afterAll(async () => {
    await sequelize.close();
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create test user
      testUser = await createTestUser({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        status: 'active',
      });
    });

    it('should successfully login with valid credentials', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/login`)
        .send(buildEncryptedLoginBody('test@example.com', 'password123'))
        .expect(200);

      const body = decryptEncryptedResponseBody(response.body);

      expect(body).toHaveProperty('success', true);
      expect(body).toHaveProperty('message', 'Login successful');
      expect(body.data).toHaveProperty('access_token');
      expect(body.data).toHaveProperty('refresh_token');
      expect(body.data).toHaveProperty('expires_at');
      expect(typeof (body.data as { access_token: string }).access_token).toBe('string');
      expect(typeof (body.data as { refresh_token: string }).refresh_token).toBe('string');
      expect(typeof (body.data as { expires_at: number }).expires_at).toBe('number');

      accessToken = (body.data as { access_token: string }).access_token;
      refreshToken = (body.data as { refresh_token: string }).refresh_token;
    });

    it('should return 401 with invalid email', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/login`)
        .send(buildEncryptedLoginBody('nonexistent@example.com', 'password123'))
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.message).toContain('Invalid email or password');
    });

    it('should return 401 with invalid password', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/login`)
        .send(buildEncryptedLoginBody('test@example.com', 'wrongpassword'))
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.message).toContain('Invalid email or password');
    });

    it('should return 401 for inactive user', async () => {
      await createTestUser({
        email: 'inactive@example.com',
        password: 'password123',
        status: 'inactive',
      });

      const response = await request(app)
        .post(`${config.apiPrefix}/auth/login`)
        .send(buildEncryptedLoginBody('inactive@example.com', 'password123'))
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.message).toContain('deactivated');
    });

    it('should return 400 with missing email', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/login`)
        .send(buildEncryptedRequestBody({ password: 'password123' }))
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should return 400 with missing password', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/login`)
        .send(buildEncryptedRequestBody({ email: 'test@example.com' }))
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should return 400 with invalid email format', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/login`)
        .send(buildEncryptedLoginBody('invalid-email', 'password123'))
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should update last_login timestamp on successful login', async () => {
      const beforeLogin = testUser.last_login;

      await request(app)
        .post(`${config.apiPrefix}/auth/login`)
        .send(buildEncryptedLoginBody('test@example.com', 'password123'))
        .expect(200);

      const updatedUser = await UserMaster.findByPk(testUser.id);
      expect(updatedUser?.last_login).not.toBe(beforeLogin);
      expect(updatedUser?.last_login).toBeInstanceOf(Date);
    });

    it('should handle concurrent login requests', async () => {
      const requests = Array(5)
        .fill(null)
        .map(() =>
          request(app)
            .post(`${config.apiPrefix}/auth/login`)
            .send(buildEncryptedLoginBody('test@example.com', 'password123'))
        );

      const responses = await Promise.all(requests);

      responses.forEach((response) => {
        const body = decryptEncryptedResponseBody(response.body);
        expect(response.status).toBe(200);
        expect(body.data).toHaveProperty('access_token');
      });
    });
  });

  describe('POST /api/auth/refresh-token', () => {
    beforeEach(async () => {
      // Create test user and login to get tokens
      testUser = await createTestUser({
        email: 'test@example.com',
        password: 'password123',
      });

      const loginResponse = await request(app)
        .post(`${config.apiPrefix}/auth/login`)
        .send(buildEncryptedLoginBody('test@example.com', 'password123'));

      const loginBody = decryptEncryptedResponseBody(loginResponse.body);
      accessToken = (loginBody.data as { access_token: string }).access_token;
      refreshToken = (loginBody.data as { refresh_token: string }).refresh_token;
    });

    it('should successfully refresh access token with valid refresh token', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/refresh-token`)
        .send({
          refreshToken: refreshToken,
        })
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('message', 'Token refreshed successfully');
      expect(response.body.data).toHaveProperty('access_token');
      expect(typeof response.body.data.access_token).toBe('string');
      expect(response.body.data.access_token).not.toBe(accessToken);
    });

    it('should return 400 when refresh token is missing', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/refresh-token`)
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.message).toContain('required');
    });

    it('should return 401 with invalid refresh token', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/refresh-token`)
        .send({
          refreshToken: 'invalid-token',
        })
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should return 401 with expired refresh token', async () => {
      // Create an expired token (this is a mock - in real scenario you'd wait or manipulate time)
      const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjE1MTYyMzkwMjJ9.invalid';

      const response = await request(app)
        .post(`${config.apiPrefix}/auth/refresh-token`)
        .send({
          refreshToken: expiredToken,
        })
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
    });

    it('should not accept access token as refresh token', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/refresh-token`)
        .send({
          refreshToken: accessToken, // Using access token instead
        })
        .expect(401);

      expect(response.body).toHaveProperty('success', false);
    });
  });

  describe('POST /api/auth/verify-token', () => {
    beforeEach(async () => {
      // Create test user and login to get tokens
      testUser = await createTestUser({
        email: 'test@example.com',
        password: 'password123',
      });

      const loginResponse = await request(app)
        .post(`${config.apiPrefix}/auth/login`)
        .send(buildEncryptedLoginBody('test@example.com', 'password123'));

      const loginBody = decryptEncryptedResponseBody(loginResponse.body);
      accessToken = (loginBody.data as { access_token: string }).access_token;
    });

    it('should return valid status for valid access token', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/verify-token`)
        .send({
          token: accessToken,
        })
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.message).toContain('valid');
      expect(response.body.data).toHaveProperty('is_valid', true);
    });

    it('should return invalid status for invalid token', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/verify-token`)
        .send({
          token: 'invalid-token',
        })
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body.data).toHaveProperty('is_valid', false);
    });

    it('should return 400 when token is missing', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/verify-token`)
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body.message).toContain('required');
    });

    it('should return invalid for expired token', async () => {
      const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjE1MTYyMzkwMjJ9.invalid';

      const response = await request(app)
        .post(`${config.apiPrefix}/auth/verify-token`)
        .send({
          token: expiredToken,
        })
        .expect(200);

      expect(response.body.data).toHaveProperty('is_valid', false);
    });

    it('should return invalid for malformed token', async () => {
      const response = await request(app)
        .post(`${config.apiPrefix}/auth/verify-token`)
        .send({
          token: 'malformed.token.string',
        })
        .expect(200);

      expect(response.body.data).toHaveProperty('is_valid', false);
    });
  });

  describe('Integration: Complete Authentication Flow', () => {
    it('should complete full authentication workflow', async () => {
      // Step 1: Create user
      testUser = await createTestUser({
        email: 'workflow@example.com',
        password: 'password123',
      });

      // Step 2: Login
      const loginResponse = await request(app)
        .post(`${config.apiPrefix}/auth/login`)
        .send(buildEncryptedLoginBody('workflow@example.com', 'password123'))
        .expect(200);

      const loginBody = decryptEncryptedResponseBody(loginResponse.body);
      const tokens = loginBody.data as {
        access_token: string;
        refresh_token: string;
      };
      expect(tokens).toHaveProperty('access_token');
      expect(tokens).toHaveProperty('refresh_token');

      // Step 3: Verify access token
      const verifyResponse = await request(app)
        .post(`${config.apiPrefix}/auth/verify-token`)
        .send({
          token: tokens.access_token,
        })
        .expect(200);

      expect(verifyResponse.body.data.is_valid).toBe(true);

      // Step 4: Refresh token
      const refreshResponse = await request(app)
        .post(`${config.apiPrefix}/auth/refresh-token`)
        .send({
          refreshToken: tokens.refresh_token,
        })
        .expect(200);

      const newAccessToken = refreshResponse.body.data.access_token;
      expect(newAccessToken).toBeDefined();
      expect(newAccessToken).not.toBe(tokens.access_token);

      // Step 5: Verify new access token
      const verifyNewResponse = await request(app)
        .post(`${config.apiPrefix}/auth/verify-token`)
        .send({
          token: newAccessToken,
        })
        .expect(200);

      expect(verifyNewResponse.body.data.is_valid).toBe(true);
    });
  });
});
