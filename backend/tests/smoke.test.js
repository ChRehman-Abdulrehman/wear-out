// Smoke test: exercises the live API end-to-end.
// Run backend first (npm run dev) and `npm run dev:db`, with ADMIN_EMAIL and ADMIN_PASSWORD set.
const BASE = process.env.API_BASE_URL || 'http://localhost:5000/api';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

const setCookieHeader = (headers) => {
  if (typeof headers.getSetCookie === 'function') return headers.getSetCookie();
  const single = headers.get('set-cookie');
  return single ? [single] : [];
};

async function main() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('ADMIN_EMAIL and ADMIN_PASSWORD are required for smoke tests.');
    process.exit(1);
  }

  const log = (...a) => console.log('•', ...a);
  let pass = 0, fail = 0;
  const ok = (cond, label) => { if (cond) { pass++; log('PASS', label); } else { fail++; console.error('FAIL', label); } };

  // health
  let r = await fetch(`${BASE}/admin/config`);
  ok(r.status === 200, 'public config reachable');

  // protected route rejects unauthenticated
  r = await fetch(`${BASE}/products`, { method: 'POST' });
  ok(r.status === 401, 'create product blocked without token');

  // public taxonomy includes the three-level shirt, trouser, winter and shoe categories
  r = await fetch(`${BASE}/categories`);
  const taxonomy = await r.json();
  const shirts = (taxonomy.categories || []).find((cat) => cat.slug === 'shirts');
  const trousers = (taxonomy.categories || []).find((cat) => cat.slug === 'trousers');
  const winterWear = (taxonomy.categories || []).find((cat) => cat.slug === 'winter-wear');
  const tShirts = shirts?.children?.find((c) => c.slug === 't-shirts');
  const jeans = trousers?.children?.find((c) => c.slug === 'jeans');
  const jackets = winterWear?.children?.find((c) => c.slug === 'jackets');
  ok(
    r.status === 200 &&
      Array.isArray(shirts?.children) &&
      shirts.children.some((c) => c.slug === 'casual-shirts') &&
      Array.isArray(tShirts?.children) &&
      tShirts.children.some((c) => c.slug === 'crew-neck'),
    'shirt categories and nested subcategories listed'
  );
  ok(
    Array.isArray(trousers?.children) &&
      trousers.children.some((c) => c.slug === 'chinos') &&
      Array.isArray(jeans?.children) &&
      jeans.children.some((c) => c.slug === 'slim-fit'),
    'trouser categories and nested subcategories listed'
  );
  ok(
    Array.isArray(winterWear?.children) &&
      winterWear.children.some((c) => c.slug === 'hoodies') &&
      Array.isArray(jackets?.children) &&
      jackets.children.some((c) => c.slug === 'puffer-jackets'),
    'winter wear categories and nested subcategories listed'
  );
  ok(taxonomy.previousSlugs?.hoodies === '/winter-wear/', 'legacy hoodies slug redirects to winter wear');

  // login — session is delivered as an httpOnly cookie, never a response token
  r = await fetch(`${BASE}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  ok(r.status === 200, 'admin login succeeds');
  const login = await r.json();
  ok(!login.token, 'admin login does not expose a session token');
  const cookies = setCookieHeader(r.headers);
  const sessionCookie = cookies.find((c) => c.startsWith('wearout_admin_session=')) || '';
  ok(Boolean(sessionCookie), 'admin session cookie issued');
  ok(/HttpOnly/i.test(sessionCookie), 'admin session cookie is HttpOnly');
  const cookie = sessionCookie.split(';')[0];
  const headers = { 'Content-Type': 'application/json', Cookie: cookie };

  // create product
  const suffix = Date.now();
  r = await fetch(`${BASE}/products`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      name: `Test Shirt ${suffix}`,
      price: 1500,
      category: 'Shirts',
      subcategory: 't-shirts',
      subSubcategory: 'crew-neck',
      sizes: ['S', 'M', 'L'],
      description: 'demo',
    }),
  });
  ok(r.status === 201, 'product created');
  const product = await r.json();

  // get products
  r = await fetch(`${BASE}/products?category=Shirts&subcategory=t-shirts&subSubcategory=crew-neck`);
  const prods = await r.json();
  ok(Array.isArray(prods.products) && prods.products.some((p) => p._id === product._id), 'product listed');

  // create order (with idempotency key for safe retries)
  const orderPayload = JSON.stringify({
    customer: { fullName: 'Test User', age: 25, city: 'Karachi', address: '123 St', whatsapp: '923001234567', email: 't@t.com', gender: 'Male' },
    items: [{ product: product._id, size: 'M', quantity: 2 }],
    deliveryCharge: 200,
  });
  const idemKey = `smoke-${suffix}-order`;
  r = await fetch(`${BASE}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idemKey },
    body: orderPayload,
  });
  ok(r.status === 201, 'order created');
  const created = await r.json();
  const order = created.order;
  ok(Boolean(order && order._id), 'order response contains order id');

  // replaying the same idempotency key returns the original order
  r = await fetch(`${BASE}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idemKey },
    body: orderPayload,
  });
  const replayed = await r.json();
  ok(
    r.status === 201 && replayed.order?._id === order._id && r.headers.get('idempotency-replayed') === 'true',
    'order idempotency replay returns same order'
  );

  // invalid phone rejected
  r = await fetch(`${BASE}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customer: { fullName: 'X', age: 25, city: 'K', address: 'A', whatsapp: 'abc', email: 't@t.com', gender: 'Male' },
      items: [{ product: product._id, size: 'M', quantity: 1 }],
      deliveryCharge: 200,
    }),
  });
  ok(r.status === 400, 'invalid phone rejected');

  // admin sees order
  r = await fetch(`${BASE}/orders`, { headers });
  const orders = await r.json();
  ok(Array.isArray(orders.orders) && orders.orders.some((o) => o._id === order._id), 'admin order list contains order');

  // update status
  r = await fetch(`${BASE}/orders/${order._id}/status`, {
    method: 'PUT', headers, body: JSON.stringify({ status: 'Completed', courier: 'TCS' }),
  });
  ok(r.status === 200, 'order status updated');

  // review submit + pending
  r = await fetch(`${BASE}/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ product: product._id, rating: 5, comment: 'Great <script>alert(1)</script> fit' }),
  });
  ok(r.status === 201, 'review submitted');
  const submitted = await r.json();
  r = await fetch(`${BASE}/reviews/pending`, { headers });
  const pending = await r.json();
  ok(Array.isArray(pending) && pending.some((review) => review._id === submitted.review._id), 'review appears pending');

  // analytics has data
  r = await fetch(`${BASE}/analytics/dashboard`, { headers });
  const dash = await r.json();
  ok(dash.total >= 1, 'dashboard reflects orders');

  r = await fetch(`${BASE}/analytics/logistics`, { headers });
  const logi = await r.json();
  ok(logi.hasData === true, 'logistics has data');

  // couriers
  r = await fetch(`${BASE}/courier/couriers`, { headers });
  const couriers = await r.json();
  ok(Array.isArray(couriers) && couriers.length >= 1, 'couriers listed');

  // cleanup
  await fetch(`${BASE}/reviews/${submitted.review._id}`, { method: 'DELETE', headers }).catch(() => {});
  await fetch(`${BASE}/products/${product._id}`, { method: 'DELETE', headers }).catch(() => {});

  // logout clears the cookie
  r = await fetch(`${BASE}/admin/logout`, { method: 'POST', headers });
  const logoutCookies = setCookieHeader(r.headers);
  ok(
    r.status === 200 && logoutCookies.some((c) => c.startsWith('wearout_admin_session=;')),
    'admin logout clears session cookie'
  );

  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
