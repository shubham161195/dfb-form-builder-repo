/**
 * Express request/response mocks for unit tests
 */

import { Request, Response } from 'express';

export function mockRequest(data: Record<string, unknown> = {}): Request {
  return {
    body: data.body ?? {},
    params: data.params ?? {},
    query: data.query ?? {},
    headers: data.headers ?? {},
    user: data.user ?? null,
    token: data.token ?? null,
  } as unknown as Request;
}

export function mockResponse(): Response {
  const res: Record<string, jest.Mock> = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.send = jest.fn().mockReturnValue(res);
  res.setHeader = jest.fn().mockReturnValue(res);

  res.sendSuccess = jest.fn((data?: unknown, message = 'Request successful') => {
    return res.status(200).json({ success: true, message, data });
  });

  res.sendCreated = jest.fn((data?: unknown, message = 'Resource created successfully') => {
    return res.status(201).json({ success: true, message, data });
  });

  res.sendError = jest.fn((message = 'Internal server error') => {
    return res.status(500).json({ success: false, message });
  });

  res.sendServerError = jest.fn((message = 'Internal server error') => {
    return res.status(500).json({ success: false, message });
  });

  res.sendBadRequest = jest.fn((message = 'Bad request', errors?: unknown) => {
    const response: Record<string, unknown> = { success: false, message };
    if (errors) {
      response.errors = errors;
    }
    return res.status(400).json(response);
  });

  res.sendUnauthorized = jest.fn((message = 'Unauthorized access') => {
    return res.status(401).json({ success: false, message });
  });

  res.sendForbidden = jest.fn((message = 'Forbidden') => {
    return res.status(403).json({ success: false, message });
  });

  res.sendNotFound = jest.fn((message = 'Resource not found') => {
    return res.status(404).json({ success: false, message });
  });

  res.sendConflict = jest.fn((message = 'Conflict', errors?: unknown) => {
    const response: Record<string, unknown> = { success: false, message };
    if (errors) {
      response.errors = errors;
    }
    return res.status(409).json(response);
  });

  res.sendServiceUnavailable = jest.fn((message = 'Service unavailable') => {
    return res.status(503).json({ success: false, message });
  });

  return res as unknown as Response;
}
