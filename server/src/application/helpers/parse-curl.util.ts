export type ParsedCurlCommand = {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: unknown;
};

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
    || (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/** Parses a minimal curl command or a plain absolute URL for the options proxy. */
export function parseCurlCommand(input: string): ParsedCurlCommand {
  const raw = input.trim().replace(/\\\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
  if (!raw) {
    throw new Error('cURL template is empty.');
  }

  if (!/^curl\b/i.test(raw)) {
    if (/^https?:\/\//i.test(raw)) {
      return { url: raw, method: 'GET', headers: {} };
    }
    throw new Error('Provide a curl command or an absolute http(s) URL.');
  }

  let method = 'GET';
  const methodFlag = raw.match(/(?:^|\s)-X\s+(['"]?)(\w+)\1/i);
  if (methodFlag) {
    method = methodFlag[2].toUpperCase();
  }

  const headers: Record<string, string> = {};
  for (const match of raw.matchAll(/(?:^|\s)-H\s+(['"])(.*?)\1/g)) {
    const header = match[2];
    const colon = header.indexOf(':');
    if (colon === -1) continue;
    const name = header.slice(0, colon).trim();
    const value = header.slice(colon + 1).trim();
    if (name) headers[name] = value;
  }

  let body: unknown;
  const dataMatch = raw.match(/(?:^|\s)(?:--data(?:-raw)?|-d)\s+(['"])([\s\S]*?)\1/i);
  if (dataMatch) {
    const payload = dataMatch[2];
    try {
      body = JSON.parse(payload);
    } catch {
      body = payload;
    }
    if (method === 'GET') method = 'POST';
  }

  const urlCandidates = [
    ...raw.matchAll(/(?:^|\s)(https?:\/\/[^\s'"]+)/gi),
    ...raw.matchAll(/['"](https?:\/\/[^'"]+)['"]/gi),
  ].map((match) => match[1]);

  const url = urlCandidates[0];
  if (!url) {
    throw new Error('cURL command does not contain an absolute http(s) URL.');
  }

  return { url, method, headers, ...(body !== undefined ? { body } : {}) };
}
