import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import Redis from 'ioredis';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const BASE = 'http://localhost:3000/api/v1';
const MENU_ID = 16;

function resolveApiKeys() {
  const raw = process.env.X_API_KEYS || '';
  const candidates = new Set();

  raw.split(',').map((k) => k.trim()).filter(Boolean).forEach((k) => candidates.add(k));

  try {
    const decoded = Buffer.from(raw, 'base64').toString('utf8');
    if (decoded && decoded !== raw) {
      decoded.split(',').map((k) => k.trim()).filter(Boolean).forEach((k) => candidates.add(k));
    }
  } catch {
    // not base64
  }

  return [...candidates];
}

async function api(method, url, { apiKey, token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers['X-API-Key'] = apiKey;
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${url}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }

  return { status: res.status, json };
}

async function scanMenuKeys(redis) {
  const prefix = process.env.REDIS_KEY_PREFIX || 'nodeapp:';
  const pattern = `${prefix}menu:*`;
  const keys = [];
  let cursor = '0';
  do {
    const [next, batch] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 200);
    cursor = next;
    keys.push(...batch);
  } while (cursor !== '0');
  return [...new Set(keys)].sort();
}

async function main() {
  const apiKeys = resolveApiKeys();
  if (!apiKeys.length) {
    throw new Error('No API keys found in X_API_KEYS');
  }

  let apiKey = apiKeys[0];
  for (const candidate of apiKeys) {
    const probe = await api('POST', '/custom-crypto/encrypt', {
      apiKey: candidate,
      body: { email: 'admin@example.com', password: 'password123' },
    });
    if (probe.status === 200) {
      apiKey = candidate;
      break;
    }
  }

  const redis = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: Number(process.env.REDIS_PORT || 6380),
    password: process.env.REDIS_PASSWORD || undefined,
    db: Number(process.env.REDIS_DB || 0),
  });

  console.log('=== Step 1: Login ===');
  const loginEnc = await api('POST', '/custom-crypto/encrypt', {
    apiKey,
    body: { email: 'admin@example.com', password: 'password123' },
  });
  if (loginEnc.status !== 200) {
    console.log('Login encrypt failed:', loginEnc);
    process.exit(1);
  }

  const login = await api('POST', '/auth/login', {
    apiKey,
    body: loginEnc.json.data,
  });
  if (login.status !== 200) {
    console.log('Login failed:', login);
    process.exit(1);
  }

  const loginDec = await api('POST', '/custom-crypto/decrypt', {
    apiKey,
    body: { request_data: login.json.response_data },
  });
  const token =
    loginDec.json?.data?.payload?.data?.access_token ||
    loginDec.json?.data?.payload?.access_token;
  if (!token) {
    console.log('Could not extract access token:', loginDec);
    process.exit(1);
  }
  console.log('Login OK');

  console.log('\n=== Step 2: Populate menu list cache ===');
  const listEnc = await api('POST', '/custom-crypto/encrypt', {
    apiKey,
    body: { page: 1, per_page: 10 },
  });
  const qs = new URLSearchParams(listEnc.json.data).toString();
  const list = await api('GET', `/menus?${qs}`, { apiKey, token });
  console.log('GET /menus status:', list.status);

  const keysBefore = await scanMenuKeys(redis);
  console.log('\nRedis menu keys BEFORE status update:', keysBefore.length);
  keysBefore.forEach((k) => console.log('  ', k));

  const listDecBefore = await api('POST', '/custom-crypto/decrypt', {
    apiKey,
    body: { request_data: list.json.response_data },
  });
  const listDataBefore =
    listDecBefore.json?.data?.payload?.data?.data ||
    listDecBefore.json?.data?.payload?.data ||
    [];
  const menuFromList = listDataBefore.find((m) => m.id === MENU_ID);
  const nextStatus = menuFromList?.is_active === false ? 'active' : 'inactive';
  console.log('Menu 16 in list - is_active:', menuFromList?.is_active, '-> toggling to:', nextStatus);

  if (!menuFromList) {
    console.log('Menu 16 not found in list - continuing with inactive status');
  }

  console.log('\n=== Step 3: PATCH /menus/16/status ===');
  const statusEnc = await api('POST', '/custom-crypto/encrypt', {
    apiKey,
    body: { status: nextStatus },
  });
  const statusRes = await api('PATCH', `/menus/${MENU_ID}/status`, {
    apiKey,
    token,
    body: statusEnc.json.data,
  });
  console.log('PATCH status:', statusRes.status, statusRes.json.message || statusRes.json);

  if (statusRes.status !== 200) {
    console.log('Status update failed');
    await redis.quit();
    process.exit(1);
  }

  const keysAfter = await scanMenuKeys(redis);
  console.log('\nRedis menu keys AFTER status update:', keysAfter.length);
  keysAfter.forEach((k) => console.log('  ', k));

  const listAfter = await api('GET', `/menus?${qs}`, { apiKey, token });
  const listDec = await api('POST', '/custom-crypto/decrypt', {
    apiKey,
    body: { request_data: listAfter.json.response_data },
  });
  const listPayload = listDec.json?.data?.payload?.data || listDec.json?.data?.payload?.data?.data || listDec.json?.data?.payload;
  const menuInList = (Array.isArray(listPayload) ? listPayload : listPayload?.data || []).find(
    (m) => m.id === MENU_ID
  );
  console.log('\nMenu 16 in list after update - is_active:', menuInList?.is_active);

  console.log('\n=== Result ===');
  const cacheCleared = keysBefore.length > 0 && keysAfter.length === 0;
  const cacheReduced = keysAfter.length < keysBefore.length;
  console.log('Cache cleared completely:', cacheCleared ? 'YES' : cacheReduced ? 'PARTIAL' : 'NO');
  console.log('List reflects new status:', menuInList?.is_active === (nextStatus === 'active') ? 'YES' : 'NO');

  await redis.quit();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
