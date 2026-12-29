import { NextFunction, Request, Response } from 'express';

import { httpLoggingMiddleware } from '@middleware/http-logging.middleware';
import { activityHttpLogger } from '@middleware/activity-http-logger.middleware';
import { httpLogger } from '@middleware/logger';
import { config } from '@/config';

jest.mock('@/config', () => ({
  config: {
    logging: {
      http: { enabled: true },
    },
  },
}));

jest.mock('@middleware/logger', () => ({
  httpLogger: jest.fn((_req: Request, _res: Response, next: NextFunction) => next()),
}));

jest.mock('@middleware/activity-http-logger.middleware', () => ({
  activityHttpLogger: jest.fn((_req: Request, _res: Response, next: NextFunction) => next()),
}));

const mockedHttpLogger = httpLogger as jest.MockedFunction<typeof httpLogger>;
const mockedActivityHttpLogger = activityHttpLogger as jest.MockedFunction<
  typeof activityHttpLogger
>;

describe('httpLoggingMiddleware', () => {
  const req = {} as unknown as Request;
  const res = {} as unknown as Response;
  let next: jest.MockedFunction<NextFunction>;

  beforeEach(() => {
    jest.clearAllMocks();
    config.logging.http.enabled = true;
    next = jest.fn();
  });

  it('calls next once and skips both child loggers when HTTP logging is disabled', () => {
    config.logging.http.enabled = false;

    httpLoggingMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
    expect(mockedHttpLogger).not.toHaveBeenCalled();
    expect(mockedActivityHttpLogger).not.toHaveBeenCalled();
  });

  it('runs httpLogger then activityHttpLogger when HTTP logging is enabled', () => {
    httpLoggingMiddleware(req, res, next);

    expect(mockedHttpLogger).toHaveBeenCalledTimes(1);
    expect(mockedHttpLogger).toHaveBeenCalledWith(req, res, expect.any(Function));
    expect(mockedActivityHttpLogger).toHaveBeenCalledTimes(1);
    expect(mockedActivityHttpLogger).toHaveBeenCalledWith(req, res, next);
    expect(mockedHttpLogger.mock.invocationCallOrder[0]).toBeLessThan(
      mockedActivityHttpLogger.mock.invocationCallOrder[0]
    );
  });

  it('forwards errors from httpLogger and skips activityHttpLogger', () => {
    const error = new Error('access log failed');
    mockedHttpLogger.mockImplementationOnce((_req, _res, cb) => {
      cb(error);
    });

    httpLoggingMiddleware(req, res, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(mockedActivityHttpLogger).not.toHaveBeenCalled();
  });
});
