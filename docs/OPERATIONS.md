# Wear Out production operations

## Deployment and rollback

1. Deploy the backend with `backend/render.yaml` (health check: `/api/health`).
2. Set every required environment variable in the Render dashboard. `SHOPKEEPER_JWT_SECRET` must be a separate long random string from `JWT_SECRET`.
3. Optional observability: set `OTEL_EXPORTER_OTLP_ENDPOINT` (and `OTEL_EXPORTER_OTLP_HEADERS` if your collector needs auth). Set `OTEL_SERVICE_NAME=wearout-backend`.
4. Optional shared cache/queue/idempotency: set `REDIS_URL`. Without Redis the API still works using in-memory fallbacks.
5. Card payments stay disabled with HTTP 503 until a real `STRIPE_SECRET_KEY` is configured.

### Automated rollback

Every successful Render deploy keeps its previous deploy available.

- Manual rollback script (defaults to the previous successful deploy, or pass `ROLLBACK_DEPLOY_ID`):
  ```bash
  RENDER_API_KEY=... RENDER_SERVICE_ID=srv-... node scripts/render-rollback.mjs
  ```
- GitHub Actions: run the **Rollback Render deploy** workflow and type `rollback` to confirm. Required repository secrets: `RENDER_API_KEY`, `RENDER_SERVICE_ID`.
- After a rollback, verify `GET /api/health` returns `{ "ok": true }` before closing the incident.

## Database backups

- `.github/workflows/backup.yml` runs daily at 02:15 UTC (and on demand) and uploads a gzip `mongodump` archive as a 30-day GitHub Actions artifact.
- Add the `MONGO_URI` repository secret pointing to the production MongoDB Atlas cluster. Use a dedicated backup user with `read` access.
- Enable Atlas Cloud Backup / point-in-time recovery on the production cluster as the primary recovery mechanism; the workflow artifact is a secondary copy.
- Restore test:
  ```bash
  docker run --rm -v "$PWD/backups:/backup" mongo:7 \
    mongorestore --uri="$MONGO_URI" --archive=/backup/<file>.archive.gz --gzip --drop
  ```
  Run restores against a staging database first.

## Load balancing and scaling

- Render provides managed load balancing and TLS in front of web services. Keep the API stateless: sessions are httpOnly cookies, uploads go to Cloudinary, and shared state uses `REDIS_URL`.
- For self-hosted deployments use `deploy/nginx.conf`: least-connections upstream, passive health checks, `X-Forwarded-For`, and WebSocket-friendly headers.
- Run at least two API instances when using the Nginx upstream. With multiple instances, configure `REDIS_URL` so product cache invalidation, the order queue, and idempotency records are shared. The built-in rate limiter uses a per-instance memory store; keep Nginx rate limiting enabled at the edge or add a shared rate-limit store before scaling out.

## Monitoring

- Admin-only JSON metrics: `GET /api/health/metrics` with an admin session cookie. Includes p50/p95/p99 request latency, per-route p95, error counts, memory, uptime, and OTLP pending span count.
- Every response carries a W3C `traceparent` header. Logs include `traceId` and `spanId` for correlation.
- When `OTEL_EXPORTER_OTLP_ENDPOINT` is set, finished request spans are exported to `/v1/traces` in OTLP/HTTP JSON format.
- Rate limits, orders, and payment calls degrade predictably: Redis/queue outages skip background jobs, Cloudinary and Stripe use circuit breakers, and order creation supports `Idempotency-Key` retries for 24 hours.
