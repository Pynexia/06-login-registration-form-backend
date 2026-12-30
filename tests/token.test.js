import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { parseBearerToken, signToken, verifyToken } from '../src/utils/token.js';

const secret = 'test-secret-with-at-least-32-characters';
const options = {
  secret,
  expiresInSeconds: 3600,
  issuer: 'test-issuer',
  audience: 'test-audience',
};
const claims = { sub: '11111111-1111-4111-8111-111111111111', role: 'user' };

test('signToken and verifyToken return subject and role for a valid token', () => {
  const token = signToken(claims, options);
  const payload = verifyToken(token, options);
  assert.equal(payload.sub, claims.sub);
  assert.equal(payload.role, claims.role);
  assert.equal(payload.iss, options.issuer);
  assert.equal(payload.aud, options.audience);
});

test('verifyToken rejects a token signed with a different secret', () => {
  const token = signToken(claims, options);
  assert.throws(() => verifyToken(token, { ...options, secret: 'another-secret-with-at-least-32-characters' }));
});

test('verifyToken rejects a tampered token', () => {
  const token = signToken(claims, options);
  const parts = token.split('.');
  parts[1] = `${parts[1].slice(0, -2)}AA`;
  assert.throws(() => verifyToken(parts.join('.'), options));
});

test('verifyToken rejects an expired token', () => {
  const token = signToken(claims, { ...options, expiresInSeconds: -10 });
  assert.throws(() => verifyToken(token, options), jwt.TokenExpiredError);
});

test('verifyToken enforces issuer and audience', () => {
  const token = signToken(claims, options);
  assert.throws(() => verifyToken(token, { ...options, issuer: 'other-issuer' }));
  assert.throws(() => verifyToken(token, { ...options, audience: 'other-audience' }));
});

test('parseBearerToken accepts Bearer tokens case-insensitively', () => {
  assert.equal(parseBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
  assert.equal(parseBearerToken('bearer abc.def.ghi'), 'abc.def.ghi');
  assert.equal(parseBearerToken('  BEARER   abc.def.ghi  '), 'abc.def.ghi');
});

test('parseBearerToken rejects missing or malformed headers', () => {
  assert.equal(parseBearerToken(undefined), null);
  assert.equal(parseBearerToken(null), null);
  assert.equal(parseBearerToken(''), null);
  assert.equal(parseBearerToken('Basic abc.def.ghi'), null);
  assert.equal(parseBearerToken('Bearer'), null);
  assert.equal(parseBearerToken('Bearer abc def'), null);
});
