/**
 * Prisma client mock factory for repository unit tests
 */

export type PrismaModelMock = {
  findUnique: jest.Mock;
  findFirst: jest.Mock;
  findMany: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  delete: jest.Mock;
  count: jest.Mock;
  upsert?: jest.Mock;
};

export function createModelMock(overrides: Partial<PrismaModelMock> = {}): PrismaModelMock {
  return {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
    upsert: jest.fn(),
    ...overrides,
  };
}

export function createPrismaMock(models: Record<string, PrismaModelMock>) {
  return {
    __esModule: true,
    default: models,
  };
}
