import assert from 'node:assert/strict';

const base = process.env.API_URL || 'http://localhost:3005';

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const finalHeaders = { ...headers };
  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';

  const res = await fetch(`${base}${path}`, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = text;
  }

  return { status: res.status, body: json, text, headers: res.headers };
}

const health = await request('/health');
assert.equal(health.status, 200);
assert.equal(health.body.status, 'ok');
assert.equal(health.headers.get('x-powered-by'), null);
assert.ok(health.headers.get('content-security-policy'));

const unauthenticated = await request('/api/v1/auth/me');
assert.equal(unauthenticated.status, 401);

const email = `smoke-${Date.now()}@example.com`;
const password = 'Str0ngPassword!23';
const registration = await request('/api/v1/auth/register', {
  method: 'POST',
  body: { fullName: 'Smoke Test User', email, password },
});
assert.equal(registration.status, 201);
assert.equal(registration.body.success, true);
assert.equal(typeof registration.body.data.token, 'string');
assert.ok(registration.body.data.token.length > 20);
assert.equal(registration.body.data.tokenType, 'Bearer');
assert.equal(typeof registration.body.data.expiresIn, 'number');
assert.equal(registration.body.data.user.email, email);
assert.equal(registration.body.data.user.role, 'user');
assert.equal('passwordHash' in registration.body.data.user, false);
assert.equal('password' in registration.body.data.user, false);

const userId = registration.body.data.user.id;

const duplicate = await request('/api/v1/auth/register', {
  method: 'POST',
  body: { fullName: 'Smoke Duplicate', email, password },
});
assert.equal(duplicate.status, 409);

const roleInjection = await request('/api/v1/auth/register', {
  method: 'POST',
  body: { fullName: 'Role Injection', email: `role-${Date.now()}@example.com`, password, role: 'admin' },
});
assert.equal(roleInjection.status, 422);

const weakPassword = await request('/api/v1/auth/register', {
  method: 'POST',
  body: { fullName: 'Weak Password', email: `weak-${Date.now()}@example.com`, password: 'password' },
});
assert.equal(weakPassword.status, 422);

const blockedOrigin = await request('/api/v1/auth/register', {
  method: 'POST',
  headers: { Origin: 'https://evil.example' },
  body: { fullName: 'Evil Origin', email: `evil-${Date.now()}@example.com`, password },
});
assert.equal(blockedOrigin.status, 403);

const badLogin = await request('/api/v1/auth/login', {
  method: 'POST',
  body: { email, password: 'WrongPassword!23' },
});
assert.equal(badLogin.status, 401);
assert.equal(badLogin.body.message, 'Invalid email or password');

const login = await request('/api/v1/auth/login', {
  method: 'POST',
  body: { email, password },
});
assert.equal(login.status, 200);
assert.equal(typeof login.body.data.token, 'string');
assert.equal(login.body.data.user.email, email);

const authHeaders = { Authorization: `Bearer ${login.body.data.token}` };

const me = await request('/api/v1/auth/me', { headers: authHeaders });
assert.equal(me.status, 200);
assert.equal(me.body.data.email, email);

const self = await request(`/api/v1/users/${userId}`, { headers: authHeaders });
assert.equal(self.status, 200);
assert.equal(self.body.data.id, userId);
assert.equal('passwordHash' in self.body.data, false);

const patched = await request(`/api/v1/users/${userId}`, {
  method: 'PATCH',
  headers: authHeaders,
  body: { fullName: 'Smoke Updated User' },
});
assert.equal(patched.status, 200);
assert.equal(patched.body.data.fullName, 'Smoke Updated User');

const nonAdminList = await request('/api/v1/users', { headers: authHeaders });
assert.equal(nonAdminList.status, 403);

const deleted = await request(`/api/v1/users/${userId}`, { method: 'DELETE', headers: authHeaders });
assert.equal(deleted.status, 204);
assert.equal(deleted.text, '');

const afterDelete = await request('/api/v1/auth/me', { headers: authHeaders });
assert.equal(afterDelete.status, 401);

console.log('Login & Registration API smoke test passed');
