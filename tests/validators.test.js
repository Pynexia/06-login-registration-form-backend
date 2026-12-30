import test from 'node:test';
import assert from 'node:assert/strict';
import {
  listUsersQuerySchema,
  loginSchema,
  registerSchema,
  updateUserSchema,
  userIdParamsSchema,
} from '../src/validators/auth.validator.js';

const validRegistration = {
  fullName: '  Jane Doe  ',
  email: '  Jane.Doe@Example.COM  ',
  password: 'Str0ngPassword!23',
};

test('registerSchema accepts valid input and normalizes email and name', () => {
  const result = registerSchema.parse(validRegistration);
  assert.equal(result.fullName, 'Jane Doe');
  assert.equal(result.email, 'jane.doe@example.com');
  assert.equal(result.password, 'Str0ngPassword!23');
});

test('registerSchema rejects short passwords', () => {
  assert.equal(registerSchema.safeParse({ ...validRegistration, password: 'Ab1' }).success, false);
});

test('registerSchema rejects passwords without an uppercase letter', () => {
  assert.equal(registerSchema.safeParse({ ...validRegistration, password: 'strongpassword1' }).success, false);
});

test('registerSchema rejects passwords without a lowercase letter', () => {
  assert.equal(registerSchema.safeParse({ ...validRegistration, password: 'STRONGPASSWORD1' }).success, false);
});

test('registerSchema rejects passwords without a digit', () => {
  assert.equal(registerSchema.safeParse({ ...validRegistration, password: 'StrongPassword!' }).success, false);
});

test('registerSchema rejects role injection', () => {
  assert.equal(registerSchema.safeParse({ ...validRegistration, role: 'admin' }).success, false);
});

test('registerSchema rejects unknown extra fields', () => {
  assert.equal(registerSchema.safeParse({ ...validRegistration, isActive: false }).success, false);
});

test('registerSchema rejects invalid emails and empty names', () => {
  assert.equal(registerSchema.safeParse({ ...validRegistration, email: 'not-an-email' }).success, false);
  assert.equal(registerSchema.safeParse({ ...validRegistration, fullName: '   ' }).success, false);
});

test('loginSchema accepts normal credentials and rejects overlength passwords', () => {
  assert.equal(loginSchema.safeParse({ email: 'USER@example.com', password: 'x' }).success, true);
  assert.equal(loginSchema.safeParse({ email: 'user@example.com', password: 'x'.repeat(129) }).success, false);
  assert.equal(loginSchema.safeParse({ email: 'user@example.com', password: 'x', role: 'admin' }).success, false);
});

test('updateUserSchema rejects an empty body and unknown fields', () => {
  assert.equal(updateUserSchema.safeParse({}).success, false);
  assert.equal(updateUserSchema.safeParse({ email: 'new@example.com' }).success, false);
});

test('updateUserSchema accepts a name or a strong password and rejects weak passwords', () => {
  assert.equal(updateUserSchema.safeParse({ fullName: '  New Name ' }).success, true);
  assert.equal(updateUserSchema.parse({ fullName: '  New Name ' }).fullName, 'New Name');
  assert.equal(updateUserSchema.safeParse({ password: 'Str0ngPassword!23' }).success, true);
  assert.equal(updateUserSchema.safeParse({ password: 'weak' }).success, false);
});

test('listUsersQuerySchema applies defaults and enforces limits', () => {
  assert.deepEqual(listUsersQuerySchema.parse({}), { page: 1, limit: 20 });
  assert.equal(listUsersQuerySchema.safeParse({ limit: 101 }).success, false);
  assert.equal(listUsersQuerySchema.safeParse({ search: 'a'.repeat(101) }).success, false);
});

test('userIdParamsSchema rejects invalid ids', () => {
  assert.equal(userIdParamsSchema.safeParse({ id: '11111111-1111-4111-8111-111111111111' }).success, true);
  assert.equal(userIdParamsSchema.safeParse({ id: 'not-a-uuid' }).success, false);
});
