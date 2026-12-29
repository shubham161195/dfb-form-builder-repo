import axios from 'axios';
import { logger } from '@config/logger';
import { parseCurlCommand } from '@application/helpers/parse-curl.util';

export type RemoteOptionsAuth = {
  type?: 'none' | 'bearer' | 'jwt' | 'api_key' | 'custom';
  tokenRef?: string;
  refreshTokenRef?: string;
  headerName?: string;
  apiKeyParam?: string;
  headers?: Record<string, string>;
  queryParams?: Record<string, string>;
  body?: Record<string, unknown>;
};

function resolveSecretRef(ref?: string): string {
  if (!ref) return '';
  const trimmed = ref.trim();
  if (trimmed.startsWith('env:')) {
    return process.env[trimmed.slice(4)] ?? '';
  }
  return trimmed;
}

function resolveHeaderSecrets(headers: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headers).map(([key, value]) => [key, resolveSecretRef(value)]),
  );
}

function assertExternalUrl(url: string): void {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('Remote options URL is invalid.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Remote options URL must use http or https.');
  }
}

/**
 * Server-side proxy for third-party option lists so credentials never ship to the browser.
 * Uses either a stored cURL template or a bare https URL (+ legacy auth block).
 */
export async function fetchRemoteFieldOptions(input: {
  url?: string;
  apiCurl?: string;
  auth?: RemoteOptionsAuth;
  params: Record<string, unknown>;
}): Promise<unknown> {
  const parsed = input.apiCurl?.trim()
    ? parseCurlCommand(input.apiCurl)
    : {
        url: input.url ?? '',
        method: 'GET',
        headers: {} as Record<string, string>,
      };

  const requestUrl = parsed.url || input.url;
  if (!requestUrl) {
    throw new Error('Remote options URL is required.');
  }
  assertExternalUrl(requestUrl);

  const auth = input.auth;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    // Some public APIs reject the default client user agent.
    'User-Agent': 'Mozilla/5.0',
    ...resolveHeaderSecrets(parsed.headers),
    ...(auth?.headers ?? {}),
  };
  const query: Record<string, unknown> = {
    ...(auth?.queryParams ?? {}),
  };

  const authType = auth?.type ?? 'none';
  const token = resolveSecretRef(auth?.tokenRef);
  if ((authType === 'bearer' || authType === 'jwt') && token) {
    const headerName = auth?.headerName?.trim() || 'Authorization';
    headers[headerName] = authType === 'bearer' ? `Bearer ${token}` : token;
  } else if (authType === 'api_key' && token) {
    query[auth?.apiKeyParam?.trim() || 'api_key'] = token;
  } else if (authType === 'custom' && auth?.headerName?.trim() && token) {
    headers[auth.headerName.trim()] = token;
  }

  const method = parsed.method.toLowerCase() === 'post' ? 'post' : 'get';
  const baseBody = parsed.body !== undefined
    ? (typeof parsed.body === 'object' && parsed.body !== null && !Array.isArray(parsed.body)
      ? parsed.body as Record<string, unknown>
      : { data: parsed.body })
    : auth?.body ?? {};
  const hasPostBody = method === 'post' && (
    Object.keys(baseBody).length > 0 || Object.keys(input.params).length > 0
  );

  try {
    const response = await axios.request({
      url: requestUrl,
      method: hasPostBody ? 'post' : method,
      headers,
      params: hasPostBody ? query : { ...query, ...input.params },
      data: hasPostBody ? { ...baseBody, ...input.params } : undefined,
      timeout: 15_000,
      validateStatus: (status) => status >= 200 && status < 300,
    });
    return response.data;
  } catch (error) {
    logger.error({ error, url: requestUrl }, 'Remote field options lookup failed');
    throw new Error('Unable to load options from the external API.');
  }
}
