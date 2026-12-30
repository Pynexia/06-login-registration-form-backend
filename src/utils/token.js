import jwt from 'jsonwebtoken';

export function signToken({ sub, role }, { secret, expiresInSeconds, issuer, audience }) {
  if (typeof sub !== 'string' || sub.length === 0) {
    throw new TypeError('Token subject is required');
  }
  if (typeof secret !== 'string' || secret.length === 0) {
    throw new TypeError('Token secret is required');
  }

  return jwt.sign({ role }, secret, {
    algorithm: 'HS256',
    issuer,
    audience,
    subject: sub,
    expiresIn: expiresInSeconds,
  });
}

export function verifyToken(token, { secret, issuer, audience }) {
  if (typeof token !== 'string' || typeof secret !== 'string') {
    throw new jwt.JsonWebTokenError('Invalid token');
  }

  const payload = jwt.verify(token, secret, {
    algorithms: ['HS256'],
    issuer,
    audience,
  });

  if (!payload || typeof payload !== 'object' || typeof payload.sub !== 'string') {
    throw new jwt.JsonWebTokenError('Invalid token payload');
  }

  return payload;
}

export function parseBearerToken(headerValue) {
  if (typeof headerValue !== 'string') return null;
  const match = /^Bearer\s+(\S+)$/i.exec(headerValue.trim());
  return match ? match[1] : null;
}
