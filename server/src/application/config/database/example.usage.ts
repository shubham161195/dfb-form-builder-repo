/**
 * Example usage of Prisma database lifecycle helpers.
 */

import prisma, { testConnection, closeConnection, connectDatabase } from './database';

export const exampleTestConnection = async (): Promise<void> => {
  await testConnection();
};

export const exampleConnectWithRetry = async (): Promise<void> => {
  await connectDatabase();
};

export const exampleQuery = async (): Promise<number> => {
  const result = await prisma.$queryRaw<{ count: bigint }[]>`SELECT COUNT(*) AS count FROM "UserMaster"`;
  return Number(result[0]?.count ?? 0);
};

export const exampleCloseConnection = async (): Promise<void> => {
  await closeConnection();
};
