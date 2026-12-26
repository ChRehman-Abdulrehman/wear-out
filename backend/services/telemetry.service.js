const crypto = require('crypto');

const MAX_SAMPLES = 5000;
const MAX_ROUTE_SAMPLES = 400;
const MAX_PENDING_SPANS = 500;

const samples = [];
const routeStats = new Map();
const pendingSpans = [];
let exporterTimer = null;
let totalRequests = 0;

function parseTraceparent(header) {
  if (!header || typeof header !== 'string') return null;
  const match = header.trim().match(/^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/i);
  if (!match) return null;
  const [, version, traceId, parentSpanId, flags] = match;
  if (version === 'ff') return null;
  if (/^0+$/.test(traceId) || /^0+$/.test(parentSpanId)) return null;
  return { traceId: traceId.toLowerCase(), parentSpanId: parentSpanId.toLowerCase(), flags: flags.toLowerCase() };
}

function startTrace(req, res) {
  const incoming = parseTraceparent(req.headers.traceparent);
  const traceId = incoming?.traceId || crypto.randomBytes(16).toString('hex');
  const spanId = crypto.randomBytes(8).toString('hex');
  const traceparent = `00-${traceId}-${spanId}-01`;
  const startMs = Date.now();
  if (res && typeof res.setHeader === 'function') res.setHeader('traceparent', traceparent);
  return {
    traceId,
    spanId,
    parentSpanId: incoming?.parentSpanId || '',
    traceFlags: '01',
    traceparent,
    startMs,
  };
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[index];
}

function summarize(durations) {
  const sorted = [...durations].sort((a, b) => a - b);
  return {
    count: sorted.length,
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
    max: sorted.length ? sorted[sorted.length - 1] : 0,
  };
}

function normalizeRoute(req) {
  if (req.route?.path) {
    const base = req.baseUrl || '';
    return `${req.method} ${base}${req.route.path}`;
  }
  return `${req.method || 'GET'} ${req.path || '/'}`;
}

function recordRequest(req, res, durationMs, trace) {
  totalRequests += 1;
  const status = Number(res.statusCode) || 0;
  const route = normalizeRoute(req);
  const sample = { route, status, durationMs, traceId: trace?.traceId || '' };
  samples.push(sample);
  if (samples.length > MAX_SAMPLES) samples.shift();

  let entry = routeStats.get(route);
  if (!entry) {
    entry = { count: 0, errors: 0, totalMs: 0, maxMs: 0, durations: [] };
    routeStats.set(route, entry);
  }
  entry.count += 1;
  if (status >= 500) entry.errors += 1;
  entry.totalMs += durationMs;
  entry.maxMs = Math.max(entry.maxMs, durationMs);
  entry.durations.push(durationMs);
  if (entry.durations.length > MAX_ROUTE_SAMPLES) entry.durations.shift();
}

function otlpEndpoint() {
  return (process.env.OTEL_EXPORTER_OTLP_ENDPOINT || '').trim();
}

function otlpHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const raw = process.env.OTEL_EXPORTER_OTLP_HEADERS || '';
  for (const pair of raw.split(',')) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = decodeURIComponent(pair.slice(0, idx).trim());
    const value = decodeURIComponent(pair.slice(idx + 1).trim());
    if (key) headers[key] = value;
  }
  return headers;
}

function buildOtlpSpan(req, res, trace, durationMs) {
  const status = Number(res.statusCode) || 0;
  const span = {
    traceId: trace.traceId,
    spanId: trace.spanId,
    name: `${req.method || 'GET'} ${req.route?.path ? (req.baseUrl || '') + req.route.path : (req.path || '/')}`,
    kind: 2,
    startTimeUnixNano: String(BigInt(trace.startMs) * 1000000n),
    endTimeUnixNano: String(BigInt(trace.startMs + durationMs) * 1000000n),
    attributes: [
      { key: 'http.request.method', value: { stringValue: String(req.method || 'GET') } },
      { key: 'url.path', value: { stringValue: String(req.originalUrl || req.path || '/').split('?')[0] } },
      { key: 'http.response.status_code', value: { intValue: status } },
    ],
    status: { code: status >= 500 ? 2 : 1 },
  };
  if (trace.parentSpanId) span.parentSpanId = trace.parentSpanId;
  return span;
}

function enqueueSpan(req, res, trace, durationMs) {
  if (!otlpEndpoint()) return;
  pendingSpans.push(buildOtlpSpan(req, res, trace, durationMs));
  if (pendingSpans.length > MAX_PENDING_SPANS) pendingSpans.shift();
  ensureExporter();
}

function ensureExporter() {
  if (exporterTimer) return;
  exporterTimer = setInterval(() => {
    flushSpans().catch(() => {});
  }, 5000);
  exporterTimer.unref?.();
}

async function flushSpans() {
  const endpoint = otlpEndpoint();
  if (!endpoint || pendingSpans.length === 0) return;
  const batch = pendingSpans.splice(0, 200);
  const body = JSON.stringify({
    resourceSpans: [{
      resource: {
        attributes: [
          { key: 'service.name', value: { stringValue: process.env.OTEL_SERVICE_NAME || 'wearout-backend' } },
          { key: 'deployment.environment', value: { stringValue: process.env.NODE_ENV || 'development' } },
        ],
      },
      scopeSpans: [{ scope: { name: 'wearout-http', version: '1.0.0' }, spans: batch }],
    }],
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${endpoint.replace(/\/+$/, '')}/v1/traces`, {
      method: 'POST',
      headers: otlpHeaders(),
      body,
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`OTLP collector responded ${response.status}`);
  } catch (err) {
    if (pendingSpans.length < MAX_PENDING_SPANS) pendingSpans.unshift(...batch.slice(-50));
  } finally {
    clearTimeout(timer);
  }
}

function finishTrace(req, res, trace, durationMs) {
  if (!trace) return;
  recordRequest(req, res, durationMs, trace);
  enqueueSpan(req, res, trace, durationMs);
}

function getMetrics() {
  const overall = summarize(samples.map((sample) => sample.durationMs));
  const routes = [];
  for (const [route, entry] of routeStats.entries()) {
    const summary = summarize(entry.durations);
    routes.push({
      route,
      count: entry.count,
      errors: entry.errors,
      avgMs: entry.count ? Math.round(entry.totalMs / entry.count) : 0,
      p95Ms: summary.p95,
      maxMs: entry.maxMs,
    });
  }
  routes.sort((a, b) => b.p95Ms - a.p95Ms);
  return {
    totalRequests,
    windowSize: samples.length,
    ...overall,
    routes: routes.slice(0, 25),
    telemetry: {
      otlpConfigured: Boolean(otlpEndpoint()),
      pendingSpans: pendingSpans.length,
    },
    memory: process.memoryUsage(),
    uptimeSeconds: Math.round(process.uptime()),
  };
}

function resetMetrics() {
  samples.length = 0;
  routeStats.clear();
  pendingSpans.length = 0;
  totalRequests = 0;
}

module.exports = {
  startTrace,
  finishTrace,
  getMetrics,
  resetMetrics,
  flushSpans,
  parseTraceparent,
};
