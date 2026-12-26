#!/usr/bin/env node
// Roll back a Render web service to its previous successful deploy.
// Usage: RENDER_API_KEY=... RENDER_SERVICE_ID=srv-... node scripts/render-rollback.mjs
// Optional: ROLLBACK_DEPLOY_ID=dep-... to target a specific deploy.

const API = 'https://api.render.com/v1';
const apiKey = process.env.RENDER_API_KEY;
const serviceId = process.env.RENDER_SERVICE_ID;
const requestedDeployId = process.env.ROLLBACK_DEPLOY_ID;

if (!apiKey || !serviceId) {
  console.error('RENDER_API_KEY and RENDER_SERVICE_ID are required.');
  process.exit(1);
}

async function render(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) {
    throw new Error(`Render API ${response.status}: ${typeof data === 'string' ? data : JSON.stringify(data)}`);
  }
  return data;
}

async function main() {
  const deploys = await render(`/services/${encodeURIComponent(serviceId)}/deploys?limit=20`);
  const list = (Array.isArray(deploys) ? deploys : []).map((entry) => entry.deploy || entry);
  const live = list.find((deploy) => deploy.status === 'live') || list.find((deploy) => deploy.status === 'succeeded');
  const candidates = list.filter((deploy) => deploy.status === 'succeeded' || deploy.status === 'live');
  const targetId = requestedDeployId || candidates.find((deploy) => deploy.id !== live?.id)?.id;

  if (!targetId) {
    throw new Error('No previous successful deploy found to roll back to.');
  }
  if (!candidates.some((deploy) => deploy.id === targetId)) {
    throw new Error(`Deploy ${targetId} is not a successful deploy for service ${serviceId}.`);
  }

  console.log(`Current live deploy: ${live?.id || 'unknown'}`);
  console.log(`Rolling back to: ${targetId}`);
  const result = await render(
    `/services/${encodeURIComponent(serviceId)}/deploys/${encodeURIComponent(targetId)}/rollback`,
    { method: 'POST', body: JSON.stringify({}) }
  );
  console.log('Rollback requested:', result?.id || result?.deploy?.id || 'accepted');
  console.log('Verify /api/health before closing the incident.');
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
