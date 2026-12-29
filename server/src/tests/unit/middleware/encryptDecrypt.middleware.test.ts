import {
  CUSTOM_REQUEST_DATA_FIELD,
  CUSTOM_RESPONSE_DATA_FIELD,
  buildEncryptedQueryParams,
  decryptCustomPayload,
  decryptCustomQueryParams,
  decryptCustomRequestBody,
  encryptCustomPayload,
  encryptCustomResponseBody,
  encryptCustomToken,
  decryptCustomTokenValue,
} from '@middleware/encryptDecrypt.middleware';
import { Request, Response } from 'express';

const createMockResponse = () => {
  const res = {
    statusCode: 200,
    locals: {} as Record<string, unknown>,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  } as unknown as Response;

  return res;
};

describe('encryptDecrypt.middleware custom crypto', () => {
  it('encrypts and decrypts custom payloads', () => {
    const payload = { user_id: 1, action: 'login' };
    const encrypted = encryptCustomPayload(payload);
    const decrypted = decryptCustomPayload(encrypted);

    expect(decrypted).toEqual(payload);
  });

  it('encrypts and decrypts long login-style payloads', () => {
    const payload = {
      success: true,
      message: 'Login successful',
      data: {
        access_token: 'a'.repeat(180),
        refresh_token: 'b'.repeat(180),
        expires_at: 1893456000,
      },
    };

    const encrypted = encryptCustomPayload(payload);
    const decrypted = decryptCustomPayload(encrypted);

    expect(decrypted).toEqual(payload);
  });

  it('encrypts and decrypts payloads larger than the legacy four-digit length limit', () => {
    const payload = { fields: Array.from({ length: 25 }, (_, index) => ({ fieldId: `field_${index}`, value: 'x'.repeat(500) })) };
    const encrypted = encryptCustomPayload(payload);

    expect(decryptCustomPayload(encrypted)).toEqual(payload);
  });

  it('rejects empty and invalid tokens', () => {
    expect(() => decryptCustomTokenValue('')).toThrow('Invalid token');
    expect(() => decryptCustomTokenValue('invalid')).toThrow('Invalid token');
  });

  it('decryptCustomQueryParams replaces req.query with decrypted params', () => {
    const req = {
      query: {
        [CUSTOM_REQUEST_DATA_FIELD]: encryptCustomPayload({
          page: 1,
          limit: 10,
          is_active: true,
        }),
      },
    } as unknown as Request;
    const res = createMockResponse();
    const next = jest.fn();

    decryptCustomQueryParams(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.query).toEqual({
      page: '1',
      limit: '10',
      is_active: 'true',
    });
  });

  it('decryptCustomQueryParams replaces req.query when query is an Express 5 getter', () => {
    const encrypted = encryptCustomPayload({ role_id: 2 });
    const req = { url: `/permissions?request_data=${encrypted}` } as unknown as Request;
    const res = createMockResponse();
    const next = jest.fn();

    Object.defineProperty(req, 'query', {
      configurable: true,
      enumerable: true,
      get() {
        return { [CUSTOM_REQUEST_DATA_FIELD]: encrypted };
      },
    });

    decryptCustomQueryParams(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.query).toEqual({ role_id: '2' });
  });

  it('encrypts and decrypts short custom token values', () => {
    const token = encryptCustomToken('hello-world');
    expect(decryptCustomTokenValue(token)).toBe('hello-world');
  });

  it('decryptCustomRequestBody replaces req.body with decrypted payload', () => {
    const payload = { email: 'user@example.com' };
    const req = {
      body: {
        [CUSTOM_REQUEST_DATA_FIELD]: encryptCustomPayload(payload),
      },
    } as unknown as Request;
    const res = createMockResponse();
    const next = jest.fn();

    decryptCustomRequestBody(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.body).toEqual(payload);
  });

  it('decryptCustomRequestBody preserves decrypted JSON arrays for bulk endpoints', () => {
    const payload = [
      {
        material_id: 1,
        quantity: 5,
        branch_id: 3,
        requested_date: 1722326400,
      },
    ];
    const req = {
      body: {
        [CUSTOM_REQUEST_DATA_FIELD]: encryptCustomPayload(payload),
      },
    } as unknown as Request;
    const res = createMockResponse();
    const next = jest.fn();

    decryptCustomRequestBody(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.body).toEqual(payload);
  });

  it('encryptCustomResponseBody wraps res.json output in response_data', () => {
    const req = {} as unknown as Request;
    const res = createMockResponse();
    const next = jest.fn();
    const plain = {
      success: true,
      message: 'Done',
      data: { id: 10 },
    };

    encryptCustomResponseBody(req, res, next);
    expect(next).toHaveBeenCalled();

    res.json(plain);

    const body = (res as unknown as { body: Record<string, unknown> }).body;

    expect(body.success).toBe(true);
    expect(body.message).toBe('Done');
    expect(typeof body[CUSTOM_RESPONSE_DATA_FIELD]).toBe('string');
    expect(res.locals).toEqual(
      expect.objectContaining({
        httpActivityPlainResponse: plain,
      })
    );

    const decrypted = decryptCustomPayload(body[CUSTOM_RESPONSE_DATA_FIELD] as string) as Record<
      string,
      unknown
    >;

    expect(decrypted).toEqual({
      message: 'Done',
      data: { id: 10 },
    });
  });

  it('encryptCustomResponseBody preserves large form schemas in response_data', () => {
    const req = {} as unknown as Request;
    const res = createMockResponse();
    const next = jest.fn();
    const fields = Array.from({ length: 25 }, (_, index) => ({
      fieldId: `field_${index}`,
      label: 'x'.repeat(500),
    }));

    encryptCustomResponseBody(req, res, next);
    res.json({ success: true, message: 'Form fetched successfully', data: { fields } });

    const body = (res as unknown as { body: Record<string, unknown> }).body;
    expect(decryptCustomPayload(body[CUSTOM_RESPONSE_DATA_FIELD] as string)).toEqual({
      message: 'Form fetched successfully',
      data: { fields },
    });
  });

  it('buildEncryptedQueryParams returns request_data and query_string', () => {
    const payload = { page: 1, limit: 10, status: 'pending' };
    const encrypted = buildEncryptedQueryParams(payload);

    expect(typeof encrypted.request_data).toBe('string');
    expect(encrypted.query_string.startsWith(`?${CUSTOM_REQUEST_DATA_FIELD}=`)).toBe(true);
    expect(decryptCustomPayload(encrypted.request_data)).toEqual(payload);
  });
});
