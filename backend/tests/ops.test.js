const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const zlib = require('node:zlib');
const express = require('express');
const compression = require('compression');

process.env.CACHE_DISABLED = 'true';

const telemetry = require('../services/telemetry.service');
const { CircuitBreaker } = require('../utils/circuitBreaker');
const { idempotency, resetIdempotencyStore } = require('../middleware/idempotency');

function listen(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server));
  });
}

test('traceparent parsing validates W3C format and rejects zero ids', () => {
  const parsed = telemetry.parseTraceparent('00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01');
  assert.deepEqual(parsed, {
    traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
    parentSpanId: '00f067aa0ba902b7',
    flags: '01',
  });
  assert.equal(telemetry.parseTraceparent('00-00000000000000000000000000000000-00f067aa0ba902b7-01'), null);
  assert.equal(telemetry.parseTraceparent('invalid'), null);
});

test('telemetry records latency percentiles and propagates traceparent', async () => {
  telemetry.resetMetrics();
  const app = express();
  app.use((req, res, next) => {
    const trace = telemetry.startTrace(req, res);
    req.traceContext = trace;
    const start = Date.now();
    res.on('finish', () => telemetry.finishTrace(req, res, trace, Date.now() - start));
    next();
  });
  app.get('/ping', (req, res) => res.json({ ok: true }));
  const server = await listen(app);
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/ping`, {
      headers: { traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01' },
    });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('traceparent'), /^00-4bf92f3577b34da6a3ce929d0e0e4736-[0-9a-f]{16}-01$/);
    await response.json();
    const metrics = telemetry.getMetrics();
    assert.equal(metrics.totalRequests, 1);
    assert.equal(metrics.p95 >= 0, true);
    assert.equal(metrics.routes[0].route, 'GET /ping');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('circuit breaker opens after failures and recovers in half-open state', async () => {
  const breaker = new CircuitBreaker('test-service', { failureThreshold: 2, cooldownMs: 20 });
  const fail = async () => { throw new Error('upstream down'); };
  await assert.rejects(() => breaker.run(fail), /upstream down/);
  await assert.rejects(() => breaker.run(fail), /upstream down/);
  assert.equal(breaker.state, 'open');
  await assert.rejects(() => breaker.run(async () => 'never'), (err) => err.code === 'CIRCUIT_OPEN' && err.statusCode === 503);
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(await breaker.run(async () => 'recovered'), 'recovered');
  assert.equal(breaker.state, 'closed');
});

test('idempotency middleware replays successful order responses and isolates keys', async () => {
  resetIdempotencyStore();
  let counter = 0;
  const app = express();
  app.use(express.json());
  app.post('/orders', idempotency({ scope: 'test-orders' }), (req, res) => {
    counter += 1;
    res.status(201).json({ order: { id: `order-${counter}` } });
  });
  const server = await listen(app);
  const url = `http://127.0.0.1:${server.address().port}/orders`;
  try {
    const first = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'checkout-key-123' }, body: '{}' });
    const second = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'checkout-key-123' }, body: '{}' });
    const third = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'checkout-key-456' }, body: '{}' });
    const bad = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'short' }, body: '{}' });
    assert.equal(first.status, 201);
    assert.deepEqual(await first.json(), { order: { id: 'order-1' } });
    assert.equal(second.status, 201);
    assert.equal(second.headers.get('idempotency-replayed'), 'true');
    assert.deepEqual(await second.json(), { order: { id: 'order-1' } });
    assert.deepEqual(await third.json(), { order: { id: 'order-2' } });
    assert.equal(counter, 2);
    assert.equal(bad.status, 400);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('compression middleware serves Brotli when requested', async () => {
  const app = express();
  app.use(compression({ threshold: 0 }));
  app.get('/large', (req, res) => res.json({ text: 'wear out '.repeat(300) }));
  const server = await listen(app);
  try {
    const result = await new Promise((resolve, reject) => {
      const req = http.get({
        host: '127.0.0.1',
        port: server.address().port,
        path: '/large',
        headers: { 'Accept-Encoding': 'br' },
      }, (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => resolve({ headers: res.headers, body: Buffer.concat(chunks) }));
      });
      req.on('error', reject);
    });
    assert.equal(result.headers['content-encoding'], 'br');
    const decoded = JSON.parse(zlib.brotliDecompressSync(result.body).toString('utf8'));
    assert.ok(decoded.text.length > 1000);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
