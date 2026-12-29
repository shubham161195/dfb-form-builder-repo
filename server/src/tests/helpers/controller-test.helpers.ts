/**
 * Shared controller test utilities
 */

import { mockRequest, mockResponse } from './mock-express';

export { mockRequest, mockResponse };

export function setupControllerTestMocks(servicePath: string) {
  jest.mock(servicePath);
  jest.mock('@config/logger', () => ({
    logger: {
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
    },
  }));
}

export const mockPaginatedResult = <T>(data: T[]) => ({
  data,
  pagination: { total_records: data.length, page: 1, per_page: 10, total_pages: 1 },
});
