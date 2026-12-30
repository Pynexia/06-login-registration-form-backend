import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../src/utils/password.js';

const password = 'Str0ngPassword!23';

test('hashPassword produces a bcrypt hash rather than plaintext', async () => {
  const hash = await hashPassword(password, 10);
  assert.notEqual(hash, password);
  assert.match(hash, /^\$2[aby]\$/);
});

test('verifyPassword succeeds with the correct password', async () => {
  const hash = await hashPassword(password, 10);
  assert.equal(await verifyPassword(password, hash), true);
});

test('verifyPassword fails with an incorrect password', async () => {
  const hash = await hashPassword(password, 10);
  assert.equal(await verifyPassword('WrongPassword!23', hash), false);
});

test('verifyPassword fails safely for missing or invalid hashes', async () => {
  assert.equal(await verifyPassword(password, undefined), false);
  assert.equal(await verifyPassword(password, null), false);
  assert.equal(await verifyPassword(password, ''), false);
  assert.equal(await verifyPassword(password, 'not-a-valid-hash'), false);
  assert.equal(await verifyPassword(password, '$2b$10$invalidhashvalue'), false);
});

test('hashPassword produces different hashes for the same password', async () => {
  const first = await hashPassword(password, 10);
  const second = await hashPassword(password, 10);
  assert.notEqual(first, second);
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword(password, second), true);
});
