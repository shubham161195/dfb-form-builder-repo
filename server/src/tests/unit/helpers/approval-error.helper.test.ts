import { Prisma } from '@prisma/client';
import { Response } from 'express';
import { handleApprovalAwareError } from '@application/helpers/approval.helper';
import { ApprovalError } from '@application/approval/approval.errors';
import { mockResponse } from '../../helpers/mock-express';

const makeP2002 = (target: string[] | string) =>
  new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: 'test',
    meta: { target },
  });

describe('handleApprovalAwareError', () => {
  it('translates Prisma P2002 unique-constraint errors into 409 Conflict', () => {
    const res = mockResponse();

    handleApprovalAwareError(makeP2002(['name']), res, 'Failed to create role');

    expect(res.sendConflict).toHaveBeenCalledWith(
      'A record with the same name already exists'
    );
    expect(res.sendServerError).not.toHaveBeenCalled();
  });

  it('handles P2002 errors when target is a string', () => {
    const res = mockResponse();

    handleApprovalAwareError(makeP2002('roles_name_key'), res, 'Failed to create role');

    expect(res.sendConflict).toHaveBeenCalledWith(
      'A record with the same roles_name_key already exists'
    );
  });

  it('handles P2002 errors with no target metadata', () => {
    const res = mockResponse();
    const error = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: 'test',
    });

    handleApprovalAwareError(error, res, 'Failed to create role');

    expect(res.sendConflict).toHaveBeenCalledWith(
      'A record with the same unique value already exists'
    );
  });

  it('maps ApprovalError status codes to the matching response', () => {
    const res = mockResponse();

    handleApprovalAwareError(new ApprovalError('Not allowed', 403), res, 'fallback');

    expect(res.sendForbidden).toHaveBeenCalledWith('Not allowed');
  });

  it('falls back to a server error for unknown errors', () => {
    const res = mockResponse();

    handleApprovalAwareError(new Error('boom'), res, 'Failed to create role');

    expect(res.sendServerError).toHaveBeenCalledWith('boom');
  });
});
