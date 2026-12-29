
import { Readable } from 'stream';

import { logger } from '@config/logger';
import { getStorageProvider } from '@config/storage';
import { getErrorMessage } from '@interfaces/common.interface';

/**
 * Storage prefix under which all JSON form definitions live.
 * Local now (./uploads/forms/*.json), S3 later (forms/*.json) — the
 * provider is swapped via config only, this service stays unchanged.
 */
const FORM_STORAGE_PREFIX = 'forms';

/**
 * Allowed form-name characters. This is the security boundary that
 * prevents path traversal — the raw request value is never used to
 * build a storage key without passing this check first.
 */
const FORM_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/;

/**
 * Form Master Service
 * Reads JSON form definitions from the configured storage provider.
 */
class FormMasterService {
  /**
   * Convert a form name (e.g. "state-form" or "state-form.json") into a
   * safe storage key, or return null if the name is not a valid slug.
   */
  private buildFormKey(formName: string): string | null {
    const normalized = formName.trim().replace(/\.json$/i, '');

    if (!FORM_NAME_PATTERN.test(normalized)) {
      return null;
    }

    return `${FORM_STORAGE_PREFIX}/${normalized}.json`;
  }

  /**
   * Collect a readable stream into a single UTF-8 string.
   * Used because the local storage provider returns file contents as a
   * stream (S3 may return a Buffer), so callers need one unified string.
  */
  private async streamToString(stream: Readable): Promise<string> {
    const chunks: Buffer[] = [];
    return new Promise((resolve, reject) => {
      stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
      stream.on('error', reject);
      stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    });
  }

  /**
   * Fetch a stored JSON form by name.
   * Returns the parsed form object, or null when the form does not exist.
   */
  async getFormJson(formName: string): Promise<unknown | null> {
    const key = this.buildFormKey(formName);
    if (!key) {
      return null;
    }

    const storage = getStorageProvider();
    console.log('Storage provider:', storage.constructor.name);
    try {
      const exists = await storage.exists(key);
      if (!exists) {
        return null;
      }

      const { body } = await storage.download(key);
      const raw = Buffer.isBuffer(body)
        ? body.toString('utf-8')
        : await this.streamToString(body as Readable);

      return JSON.parse(raw);
    } catch (error: unknown) {
      const message = getErrorMessage(error);

      if (message.includes('File not found')) {
        return null;
      }

      logger.error({ error, key }, 'Error reading form JSON from storage');
      throw error;
    }
  }
}

export default new FormMasterService();
