import { ZodError, z } from 'zod';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { Prisma } from '@prisma/client';
import { classifyError } from '@application/utils/errorClassifier.util';
import {
  AppError,
  BadRequestException,
  UnauthorizedException,
  ValidationException,
  NotFoundException,
  ConflictException,
} from '@application/errors';

describe('classifyError', () => {
  it('passes through AppError', () => {
    const err = new BadRequestException('nope');
    expect(classifyError(err)).toBe(err);
  });

  it('maps ZodError to ValidationException', () => {
    try {
      z.object({ email: z.string().email() }).parse({ email: 'x' });
    } catch (e) {
      const classified = classifyError(e);
      expect(classified).toBeInstanceOf(ValidationException);
      expect(classified.statusCode).toBe(422);
      expect(classified.details).toBeTruthy();
    }
  });

  it('maps JWT errors to UnauthorizedException', () => {
    expect(classifyError(new JsonWebTokenError('bad'))).toBeInstanceOf(UnauthorizedException);
    expect(classifyError(new TokenExpiredError('expired', new Date()))).toBeInstanceOf(
      UnauthorizedException
    );
  });

  it('maps Prisma known codes', () => {
    const notFound = new Prisma.PrismaClientKnownRequestError('nf', {
      code: 'P2025',
      clientVersion: '5',
    });
    expect(classifyError(notFound)).toBeInstanceOf(NotFoundException);

    const unique = new Prisma.PrismaClientKnownRequestError('u', {
      code: 'P2002',
      clientVersion: '5',
    });
    expect(classifyError(unique)).toBeInstanceOf(ConflictException);
  });

  it('maps Multer-like errors to BadRequestException', () => {
    const multerErr = Object.assign(new Error('File too large'), {
      name: 'MulterError',
      code: 'LIMIT_FILE_SIZE',
    });
    expect(classifyError(multerErr)).toBeInstanceOf(BadRequestException);
  });

  it('maps unknown to InternalServerException-shaped AppError', () => {
    const classified = classifyError(new Error('unexpected'));
    expect(classified).toBeInstanceOf(AppError);
    expect(classified.statusCode).toBe(500);
    expect(classified.errorCode).toBe('INTERNAL_SERVER_ERROR');
    expect(classified.isOperational).toBe(false);
  });

  it('maps non-Error values', () => {
    const classified = classifyError('string fail');
    expect(classified.statusCode).toBe(500);
    expect(classified.message).toContain('string fail');
  });
});
