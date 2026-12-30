import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseBearerToken, verifyToken } from '../utils/token.js';

export const requireAuth = asyncHandler(async (req, res, next) => {
  const token = parseBearerToken(req.get('Authorization'));
  if (!token) {
    throw new ApiError(401, 'Invalid or expired token');
  }

  let payload;
  try {
    payload = verifyToken(token, {
      secret: env.JWT_SECRET,
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    });
  } catch {
    throw new ApiError(401, 'Invalid or expired token');
  }

  const user = await User.findByPk(payload.sub, { attributes: { exclude: ['passwordHash'] } });
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid or expired token');
  }

  req.user = user;
  next();
});

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return next(new ApiError(403, 'Admin access required'));
  }
  return next();
}
