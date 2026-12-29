import { ZodError } from 'zod';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { Prisma } from '@prisma/client';
import {
  AppError,
  BadRequestException,
  UnauthorizedException,
  ValidationException,
  NotFoundException,
  ConflictException,
} from '@application/errors';

const prismaKnownRequestErrorToAppError = (
  err: Prisma.PrismaClientKnownRequestError
): AppError => {
  switch (err.code) {
    case 'P2025':
      return new NotFoundException(err.message);
    case 'P2002':
      return new ConflictException(err.message);
    default:
      return new BadRequestException(err.message);
  }
};

export const classifyError = (err: unknown): AppError => {
  if (err instanceof AppError) {
    return err;
  }

  if (err instanceof ZodError) {
    return new ValidationException(err.message, JSON.stringify(err.issues));
  }

  if (err instanceof JsonWebTokenError || err instanceof TokenExpiredError) {
    return new UnauthorizedException(err.message);
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    return prismaKnownRequestErrorToAppError(err);
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return new BadRequestException(err.message);
  }

  if (err instanceof Error && err.name === 'MulterError') {
    return new BadRequestException(err.message);
  }

  if (err instanceof Error) {
    const classified = new AppError(err.message, 500, false);
    classified.stack = err.stack;
    return classified;
  }

  return new AppError(String(err), 500, false);
};
