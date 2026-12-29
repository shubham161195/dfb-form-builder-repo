import { getErrorMessage } from '@interfaces/common.interface';
import {
  CUSTOM_REQUEST_DATA_FIELD,
  buildEncryptedQueryParams,
  decryptCustomPayload,
  encryptCustomPayload,
  parseDecryptedQueryPayload,
} from '@middleware/encryptDecrypt.middleware';
import { Request, Response } from 'express';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

class CustomCryptoController {
  /**
   * Encrypt a plain JSON payload into request_data.
   * POST /api/v1/custom-crypto/encrypt
   */
  async encryptRequest(req: Request, res: Response): Promise<void> {
    try {
      const body = req.body as { slug?: string; [key: string]: unknown };
      const { slug, ...payload } = body;

      if (!isRecord(payload) || Object.keys(payload).length === 0) {
        res.sendBadRequest('request body is required');
        return;
      }

      res.sendSuccess(
        {
          [CUSTOM_REQUEST_DATA_FIELD]: encryptCustomPayload(payload, slug),
        },
        'Request payload encrypted successfully'
      );
    } catch (error: unknown) {
      res.sendBadRequest(getErrorMessage(error) || 'Failed to encrypt request payload');
    }
  }

  /**
   * Decrypt request_data back to plain JSON.
   * POST /api/v1/custom-crypto/decrypt
   */
  async decryptRequest(req: Request, res: Response): Promise<void> {
    try {
      const encrypted = req.body?.[CUSTOM_REQUEST_DATA_FIELD];

      if (!encrypted || typeof encrypted !== 'string' || !encrypted.trim()) {
        res.sendBadRequest(`${CUSTOM_REQUEST_DATA_FIELD} is required`);
        return;
      }

      res.sendSuccess(
        { payload: decryptCustomPayload(encrypted.trim()) },
        'Request payload decrypted successfully'
      );
    } catch (error: unknown) {
      res.sendBadRequest(getErrorMessage(error) || 'Failed to decrypt request payload');
    }
  }

  /**
   * Encrypt plain query parameters for GET requests.
   * POST /api/v1/custom-crypto/encrypt-query
   */
  async encryptQuery(req: Request, res: Response): Promise<void> {
    try {
      const body = req.body as { slug?: string; [key: string]: unknown };
      const { slug, ...payload } = body;

      if (!isRecord(payload) || Object.keys(payload).length === 0) {
        res.sendBadRequest('query parameters object is required');
        return;
      }

      const encrypted = buildEncryptedQueryParams(payload, slug);

      res.sendSuccess(encrypted, 'Query parameters encrypted successfully');
    } catch (error: unknown) {
      res.sendBadRequest(getErrorMessage(error) || 'Failed to encrypt query parameters');
    }
  }

  /**
   * Decrypt request_data back to query parameters object.
   * POST /api/v1/custom-crypto/decrypt-query
   */
  async decryptQuery(req: Request, res: Response): Promise<void> {
    try {
      const encrypted = req.body?.[CUSTOM_REQUEST_DATA_FIELD];

      if (!encrypted || typeof encrypted !== 'string' || !encrypted.trim()) {
        res.sendBadRequest(`${CUSTOM_REQUEST_DATA_FIELD} is required`);
        return;
      }

      const decrypted = decryptCustomPayload(encrypted.trim());
      const query = parseDecryptedQueryPayload(decrypted);

      if (!query) {
        res.sendBadRequest('Invalid encrypted query payload');
        return;
      }

      res.sendSuccess({ query }, 'Query parameters decrypted successfully');
    } catch (error: unknown) {
      res.sendBadRequest(getErrorMessage(error) || 'Failed to decrypt query parameters');
    }
  }
}

export default new CustomCryptoController();
