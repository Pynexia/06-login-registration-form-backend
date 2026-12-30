import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signToken } from '../utils/token.js';
import { toUserView } from '../views/user.view.js';

const DUMMY_PASSWORD_HASH = '$2b$12$KevtSPS0GSf7oSvkdds7eeDNwbsbMiD.giyV2Nu5CGgZasxheBI1C';

function issueAuthPayload(user) {
  const token = signToken(
    { sub: user.id, role: user.role },
    {
      secret: env.JWT_SECRET,
      expiresInSeconds: env.JWT_EXPIRES_IN_SECONDS,
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    },
  );

  return {
    user: toUserView(user),
    token,
    tokenType: 'Bearer',
    expiresIn: env.JWT_EXPIRES_IN_SECONDS,
  };
}

export async function registerUser({ fullName, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await hashPassword(password, env.BCRYPT_ROUNDS);

  let user;
  try {
    user = await User.create({
      fullName,
      email: normalizedEmail,
      passwordHash,
      role: 'user',
    });
  } catch (error) {
    if (error?.name === 'SequelizeUniqueConstraintError') {
      throw new ApiError(409, 'Email already registered');
    }
    throw error;
  }

  return issueAuthPayload(user);
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ where: { email: normalizedEmail } });
  const passwordMatches = await verifyPassword(password, user?.isActive ? user.passwordHash : DUMMY_PASSWORD_HASH);

  if (!user || !user.isActive || !passwordMatches) {
    throw new ApiError(401, 'Invalid email or password');
  }

  return issueAuthPayload(user);
}
