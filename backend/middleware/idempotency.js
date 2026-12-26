const { getJson, setJson } = require('../services/cache.service');

const memory = new Map();
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;

const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of memory.entries()) {
    if (entry && entry.state === 'done' && entry.expiresAt <= now) memory.delete(key);
  }
}, 5 * 60 * 1000);
cleanupTimer.unref?.();

function replay(res, entry, key) {
  res.set('Idempotency-Key', key);
  res.set('Idempotency-Replayed', 'true');
  return res.status(entry.status).json(entry.body);
}

function idempotency({ scope = 'default', ttlMs = DEFAULT_TTL_MS } = {}) {
  return async (req, res, next) => {
    const rawKey = req.get('Idempotency-Key');
    if (!rawKey) return next();

    const trimmed = String(rawKey).trim();
    if (trimmed.length < 8 || trimmed.length > 128 || !/^[A-Za-z0-9._:-]+$/.test(trimmed)) {
      return res.status(400).json({ message: 'Idempotency-Key must be 8-128 safe characters' });
    }

    const key = `${scope}:${trimmed}`;
    let entry = memory.get(key);
    if (!entry) {
      memory.set(key, { state: 'pending' });
      const shared = await getJson(`idem:${key}`).catch(() => null);
      if (shared && shared.state === 'done') {
        memory.set(key, shared);
        return replay(res, shared, trimmed);
      }
      entry = null;
    } else if (entry.state === 'done') {
      return replay(res, entry, trimmed);
    } else if (entry.state === 'pending') {
      return res.status(409).json({ message: 'A request with this Idempotency-Key is still processing' });
    }

    res.set('Idempotency-Key', trimmed);
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const record = { state: 'done', status: res.statusCode, body, expiresAt: Date.now() + ttlMs };
        memory.set(key, record);
        setJson(`idem:${key}`, record, Math.floor(ttlMs / 1000)).catch(() => {});
      } else {
        const current = memory.get(key);
        if (current && current.state === 'pending') memory.delete(key);
      }
      return originalJson(body);
    };

    res.on('close', () => {
      if (res.writableEnded) return;
      const current = memory.get(key);
      if (current && current.state === 'pending') memory.delete(key);
    });

    return next();
  };
}

function resetIdempotencyStore() {
  memory.clear();
}

module.exports = { idempotency, resetIdempotencyStore };
