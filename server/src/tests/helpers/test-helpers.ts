/**
 * Test Helper Functions
 * Shared utilities for testing
 */

import bcrypt from 'bcryptjs';
import prisma from '@application/databases/prisma/prisma.client';

import { mockRequest, mockResponse } from './mock-express';

export { mockRequest, mockResponse };

/**
 * Create a test user in the database
 */
export async function createTestUser(overrides?: Record<string, unknown>) {
  const plainPassword =
    typeof overrides?.password === 'string' ? overrides.password : 'password123';
  const { password: _password, ...rest } = overrides ?? {};
  const hashedPassword = await hashPassword(plainPassword);

  return prisma.userMaster.create({
    data: {
      name: 'Test User',
      email: 'test@example.com',
      password: hashedPassword,
      status: 'ACTIVE',
      ...rest,
    },
  });
}

/**
 * Create multiple test users
 */
export async function createTestUsers(count: number) {
  const users = [];
  for (let i = 0; i < count; i++) {
    users.push(
      await createTestUser({
        name: `Test User ${i + 1}`,
        email: `test${i + 1}@example.com`,
      })
    );
  }
  return users;
}

/**
 * Clean up test data from database
 */
export async function cleanupDatabase() {
  try {
    await prisma.userMaster.deleteMany({});
  } catch (error) {
    console.error('Error cleaning up database:', error);
  }
}

/**
 * Generate a hashed password for testing
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

/**
 * Mock Express Request
 */
export function mockRequestLegacy(data: Record<string, unknown> = {}) {
  return mockRequest(data);
}

/**
 * Mock Express Response
 */
export function mockResponseLegacy() {
  return mockResponse();
}

/**
 * Wait for a specified time (useful for async tests)
 */
export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const mockPaginatedRepoResult = <T>(data: T[] = []) => ({
  data,
  total: data.length,
  page: 1,
  limit: 10,
  pages: data.length > 0 ? 1 : 0,
});
