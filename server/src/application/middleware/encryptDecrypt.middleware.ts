import { NextFunction, Request, Response } from 'express';
import { config } from '@/config';
import { replaceRequestQuery } from '@application/utils/request-query.util';
import { HTTP_ACTIVITY_PLAIN_RESPONSE_KEY } from './activity-http-logger.middleware';
import { responseHandler } from './responseHandler';

const chars = config.encrypt_decrypt_key;

const numToChar = (num: number): string => chars[num % 62];
const charToNum = (char: string): number => chars.indexOf(char);

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/** Request envelope field name for encrypted payload data. */
export const CUSTOM_REQUEST_DATA_FIELD = 'request_data';
/** Response envelope field name for encrypted payload data. */
export const CUSTOM_RESPONSE_DATA_FIELD = 'response_data';

const TOKEN_DAY_LENGTH = 2;
const LEGACY_PAYLOAD_LENGTH_WIDTH = 4;
const EXTENDED_LENGTH_MARKER = '~';
const EXTENDED_PAYLOAD_LENGTH_WIDTH = 8;
const MAX_EXTENDED_PAYLOAD_LENGTH = 10 ** EXTENDED_PAYLOAD_LENGTH_WIDTH - 1;

/**
 * Encode a string into the custom base-62 character alphabet.
 *
 * @param str
 * @returns encoded token string
 */
export const encodeString = (str: string): string => {
  let result = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    const high = Math.floor(code / 62);
    const low = code % 62;
    result += numToChar(high) + numToChar(low);
  }

  return result;
};

/**
 * Decode a base-62 token back into the original string.
 *
 * @param token
 * @returns decoded string
 */
export const decodeString = (token: string): string => {
  if (!token || token.length % 2 !== 0) {
    throw new Error('Invalid token');
  }

  let result = '';

  for (let i = 0; i < token.length; i += 2) {
    const high = charToNum(token[i]);
    const low = charToNum(token[i + 1]);

    if (high < 0 || low < 0) {
      throw new Error('Invalid token');
    }

    const code = high * 62 + low;
    result += String.fromCharCode(code);
  }
  return result;
};

/**
 * Build an encrypted custom token with day prefix, length header, payload, and slug.
 *
 * @param inputString
 * @param slug
 * @returns encrypted token string
 */
export const encryptCustomToken = (inputString: string, slug: string = 'bs255T'): string => {
  const dd = String(new Date().getDate()).padStart(TOKEN_DAY_LENGTH, '0');
  let base: string;
  if (inputString.length < 10 ** LEGACY_PAYLOAD_LENGTH_WIDTH) {
    const inputLength = inputString.length.toString().padStart(LEGACY_PAYLOAD_LENGTH_WIDTH, '0');
    base = `${dd}${inputLength}${inputString}${slug}`;
  } else {
    if (inputString.length > MAX_EXTENDED_PAYLOAD_LENGTH) {
      throw new Error(`Payload exceeds the maximum supported length of ${MAX_EXTENDED_PAYLOAD_LENGTH}`);
    }
    const inputLength = inputString.length.toString().padStart(EXTENDED_PAYLOAD_LENGTH_WIDTH, '0');
    base = `${dd}${EXTENDED_LENGTH_MARKER}${inputLength}${inputString}${slug}`;
  }
  return encodeString(base);
};

/**
 * Decrypt a custom token and return its payload string.
 *
 * @param token
 * @returns decrypted payload
 */
export const decryptCustomTokenValue = (token: string): string => {
  if (!token || !token.trim()) {
    throw new Error('Invalid token');
  }

  const decoded = decodeString(token.trim());
  const usesExtendedLength = decoded[TOKEN_DAY_LENGTH] === EXTENDED_LENGTH_MARKER;
  const lengthStart = TOKEN_DAY_LENGTH + (usesExtendedLength ? 1 : 0);
  const lengthWidth = usesExtendedLength ? EXTENDED_PAYLOAD_LENGTH_WIDTH : LEGACY_PAYLOAD_LENGTH_WIDTH;
  const headerLength = lengthStart + lengthWidth;

  if (decoded.length < headerLength) {
    throw new Error('Invalid token');
  }

  const lengthValue = decoded.slice(lengthStart, headerLength);
  if (!/^\d+$/.test(lengthValue)) {
    throw new Error('Invalid token');
  }
  const inputLength = Number(lengthValue);

  if (!Number.isFinite(inputLength) || inputLength < 0) {
    throw new Error('Invalid token');
  }

  const payload = decoded.slice(headerLength, headerLength + inputLength);

  if (payload.length !== inputLength) {
    throw new Error('Invalid token');
  }

  return payload;
};

/**
 * Serialize and encrypt arbitrary request/response payload data.
 *
 * @param data
 * @param slug
 * @returns encrypted token string
 */
export const encryptCustomPayload = (data: unknown, slug?: string): string => {
  const serialized = typeof data === 'string' ? data : JSON.stringify(data);
  return encryptCustomToken(serialized, slug);
};

/**
 * Encrypt query payload data and build the matching query string fragment.
 *
 * @param data
 * @param slug
 * @returns encrypted token and full query string
 */
export const buildEncryptedQueryParams = (
  data: Record<string, unknown>,
  slug?: string
): { request_data: string; query_string: string } => {
  const request_data = encryptCustomPayload(data, slug);
  return {
    request_data,
    query_string: `?${CUSTOM_REQUEST_DATA_FIELD}=${encodeURIComponent(request_data)}`,
  };
};

/**
 * Decrypt a custom token and parse JSON payload when present.
 *
 * @param token
 * @returns parsed object or raw decrypted string
 */
export const decryptCustomPayload = (token: string): unknown => {
  const decrypted = decryptCustomTokenValue(token);

  try {
    return JSON.parse(decrypted) as unknown;
  } catch {
    return decrypted;
  }
};

/**
 * Validate the `x-api-token` header before allowing the request through.
 *
 * @param req
 * @param res
 * @param next
 */
export const decryptCustomToken = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const token = req.headers['x-api-token'];
    if (!token || Array.isArray(token)) {
      responseHandler.sendUnauthorized(req, res, 'Invalid API Token');
      return;
    }

    decryptCustomTokenValue(token);
    next();
  } catch (error) {
    responseHandler.sendUnauthorized(req, res, getErrorMessage(error));
  }
};

/**
 * Validate the `x-api-token` header for encrypted API requests.
 *
 * @param req
 * @param res
 * @param next
 */
export const decryptCustomRequest = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const token = req.headers['x-api-token'];
    if (!token || Array.isArray(token)) {
      responseHandler.sendUnauthorized(req, res, 'Invalid API Token');
      return;
    }

    decryptCustomTokenValue(token);
    next();
  } catch (error) {
    responseHandler.sendUnauthorized(req, res, getErrorMessage(error));
  }
};

/**
 * Decrypt `request_data` from the JSON body and replace `req.body`.
 *
 * @param req
 * @param res
 * @param next
 */
export const decryptCustomRequestBody = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const encrypted = req.body?.[CUSTOM_REQUEST_DATA_FIELD];

    if (!encrypted || typeof encrypted !== 'string' || !encrypted.trim()) {
      responseHandler.sendBadRequest(req, res, `${CUSTOM_REQUEST_DATA_FIELD} is required`);
      return;
    }

    const decrypted = decryptCustomPayload(encrypted.trim());
    if (Array.isArray(decrypted)) {
      req.body = decrypted;
    } else if (isRecord(decrypted)) {
      req.body = decrypted;
    } else {
      req.body = { payload: decrypted };
    }
    next();
  } catch (error) {
    responseHandler.sendBadRequest(req, res, getErrorMessage(error));
  }
};

/**
 * Decrypt body `request_data` when present; otherwise leave plaintext bodies alone.
 * Useful for endpoints that support both encrypted admin clients and plain callers.
 */
export const optionalDecryptCustomRequestBody = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const encrypted = req.body?.[CUSTOM_REQUEST_DATA_FIELD];
  if (!encrypted || typeof encrypted !== 'string' || !encrypted.trim()) {
    next();
    return;
  }
  decryptCustomRequestBody(req, res, next);
};

const queryValueToString = (value: unknown): string => {
  if (value === null) {
    return 'null';
  }
  if (value === undefined) {
    return '';
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }
  return String(value);
};

/**
 * Normalize decrypted query payload into a flat key/value record.
 *
 * @param decrypted
 * @returns parsed query record or null when invalid
 */
export const parseDecryptedQueryPayload = (decrypted: unknown): Record<string, unknown> | null => {
  if (isRecord(decrypted)) {
    return decrypted;
  }

  if (typeof decrypted !== 'string' || !decrypted.trim()) {
    return null;
  }

  const trimmed = decrypted.trim();

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (isRecord(parsed)) {
      return parsed;
    }
  } catch {
    // fall through to query-string parsing
  }

  const queryPart = trimmed.startsWith('?') ? trimmed.slice(1) : trimmed;
  if (!queryPart.includes('=')) {
    return null;
  }

  const params = new URLSearchParams(queryPart);
  const record: Record<string, unknown> = {};

  for (const [key, value] of params.entries()) {
    record[key] = value;
  }

  return Object.keys(record).length > 0 ? record : null;
};

/**
 * Decrypt `request_data` from query params and merge into `req.query`.
 *
 * @param req
 * @param res
 * @param next
 */
export const decryptCustomQueryParams = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const encryptedRaw = req.query[CUSTOM_REQUEST_DATA_FIELD];
    const encrypted = Array.isArray(encryptedRaw) ? encryptedRaw[0] : encryptedRaw;

    if (!encrypted || typeof encrypted !== 'string' || !encrypted.trim()) {
      responseHandler.sendBadRequest(req, res, `${CUSTOM_REQUEST_DATA_FIELD} is required`);
      return;
    }

    const decrypted = decryptCustomPayload(encrypted.trim());
    const queryPayload = parseDecryptedQueryPayload(decrypted);

    if (!queryPayload) {
      responseHandler.sendBadRequest(req, res, 'Invalid encrypted query payload');
      return;
    }

    const decryptedQuery: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(queryPayload)) {
      if (value !== undefined) {
        decryptedQuery[key] = queryValueToString(value);
      }
    }

    replaceRequestQuery(req, decryptedQuery);
    next();
  } catch (error) {
    responseHandler.sendBadRequest(req, res, getErrorMessage(error));
  }
};

/**
 * Decrypt query `request_data` when present; otherwise continue with plaintext query.
 */
export const optionalDecryptCustomQueryParams = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const encryptedRaw = req.query[CUSTOM_REQUEST_DATA_FIELD];
  if (encryptedRaw === undefined || encryptedRaw === null || encryptedRaw === '') {
    next();
    return;
  }
  decryptCustomQueryParams(req, res, next);
};

/**
 * True when encrypted (or plaintext) query targets the legacy static-form lookup.
 * Peeks without mutating `req.query` so legacy middleware can decrypt again.
 */
export const isLegacyFormLookupQuery = (req: Request): boolean => {
  if (req.query.formaction !== undefined) {
    return true;
  }

  const encryptedRaw = req.query[CUSTOM_REQUEST_DATA_FIELD];
  const encrypted = Array.isArray(encryptedRaw) ? encryptedRaw[0] : encryptedRaw;
  if (!encrypted || typeof encrypted !== 'string' || !encrypted.trim()) {
    return false;
  }

  try {
    const queryPayload = parseDecryptedQueryPayload(decryptCustomPayload(encrypted.trim()));
    return Boolean(queryPayload && queryPayload.formaction !== undefined);
  } catch {
    return false;
  }
};

/**
 * Wrap `res.json` to encrypt successful response payloads.
 *
 * @param req
 * @param res
 * @param next
 */
export const encryptCustomResponseBody = (req: Request, res: Response, next: NextFunction): void => {
  const originalJson = res.json.bind(res);

  res.json = (body: unknown): Response => {
    // Preserve plaintext for activity HTTP logs (wired outer; activity sees ciphertext otherwise)
    res.locals[HTTP_ACTIVITY_PLAIN_RESPONSE_KEY] = body;

    if (!isRecord(body)) {
      return originalJson(body);
    }

    const success = body.success !== false;
    const message = typeof body.message === 'string' ? body.message : undefined;
    const payload: Record<string, unknown> = {};

    if (message !== undefined) {
      payload.message = message;
    }
    if (body.data !== undefined) {
      payload.data = body.data;
    }
    if (body.errors !== undefined) {
      payload.errors = body.errors;
    }
    if (body.permissions !== undefined) {
      payload.permissions = body.permissions;
    }
    if (body.meta !== undefined) {
      payload.meta = body.meta;
    }

    return originalJson({
      success,
      ...(message !== undefined ? { message } : {}),
      [CUSTOM_RESPONSE_DATA_FIELD]: encryptCustomPayload(payload),
    });
  };

  next();
};