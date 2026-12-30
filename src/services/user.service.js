import { Op } from 'sequelize';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { hashPassword } from '../utils/password.js';
import { toUserView } from '../views/user.view.js';

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export async function listUsers({ page, limit, search }) {
  const where = {};
  if (search) {
    const pattern = `%${escapeLike(search)}%`;
    where[Op.or] = [{ fullName: { [Op.iLike]: pattern } }, { email: { [Op.iLike]: pattern } }];
  }

  const { rows, count } = await User.findAndCountAll({
    where,
    limit,
    offset: (page - 1) * limit,
    order: [['createdAt', 'DESC'], ['id', 'ASC']],
    attributes: { exclude: ['passwordHash'] },
  });

  return {
    data: rows.map(toUserView),
    meta: {
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit),
    },
  };
}

export async function getUserById(id) {
  const user = await User.findByPk(id, { attributes: { exclude: ['passwordHash'] } });
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return toUserView(user);
}

export async function updateUserById(id, { fullName, password }) {
  const user = await User.findByPk(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (fullName !== undefined) {
    user.fullName = fullName;
  }
  if (password !== undefined) {
    user.passwordHash = await hashPassword(password, env.BCRYPT_ROUNDS);
  }

  await user.save();
  return toUserView(user);
}

export async function deleteUserById(id) {
  const deleted = await User.destroy({ where: { id } });
  if (!deleted) {
    throw new ApiError(404, 'User not found');
  }
}
