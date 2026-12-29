import {
  CUSTOM_REQUEST_DATA_FIELD,
  CUSTOM_RESPONSE_DATA_FIELD,
  buildEncryptedQueryParams,
  decryptCustomPayload,
  encryptCustomPayload,
} from '@middleware/encryptDecrypt.middleware';

export const buildEncryptedRequestBody = (payload: Record<string, unknown>) => ({
  [CUSTOM_REQUEST_DATA_FIELD]: encryptCustomPayload(payload),
});

export const decryptEncryptedResponseBody = (
  body: Record<string, unknown>
): Record<string, unknown> => {
  const encrypted = body[CUSTOM_RESPONSE_DATA_FIELD];

  if (typeof encrypted !== 'string') {
    return body;
  }

  const decrypted = decryptCustomPayload(encrypted);

  if (typeof decrypted !== 'object' || decrypted === null || Array.isArray(decrypted)) {
    return body;
  }

  return {
    success: body.success,
    message: body.message ?? (decrypted as Record<string, unknown>).message,
    ...(decrypted as Record<string, unknown>),
  };
};

export const buildEncryptedLoginBody = (email: string, password: string) =>
  buildEncryptedRequestBody({ email, password });

export const buildEncryptedQuery = (payload: Record<string, unknown>) => {
  const { request_data } = buildEncryptedQueryParams(payload);
  return {
    [CUSTOM_REQUEST_DATA_FIELD]: request_data,
  };
};
