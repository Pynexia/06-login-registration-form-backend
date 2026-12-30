import bcrypt from 'bcrypt';

export async function hashPassword(password, rounds = 12) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new TypeError('Password must be a non-empty string');
  }
  if (!Number.isInteger(rounds) || rounds < 4 || rounds > 31) {
    throw new RangeError('Bcrypt rounds must be an integer between 4 and 31');
  }
  return bcrypt.hash(password, rounds);
}

export async function verifyPassword(password, hash) {
  if (typeof password !== 'string' || typeof hash !== 'string' || hash.length < 20) {
    return false;
  }
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}
