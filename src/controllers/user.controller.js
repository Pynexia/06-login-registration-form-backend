import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { deleteUserById, getUserById, listUsers, updateUserById } from '../services/user.service.js';

function assertSelfOrAdmin(requester, targetId) {
  if (requester.role !== 'admin' && requester.id !== targetId) {
    throw new ApiError(403, 'Access denied');
  }
}

export const list = asyncHandler(async (req, res) => {
  const result = await listUsers(req.validated.query);
  res.status(200).json({ success: true, data: result.data, meta: result.meta });
});

export const getById = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  assertSelfOrAdmin(req.user, id);
  const user = await getUserById(id);
  res.status(200).json({ success: true, data: user });
});

export const updateById = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  assertSelfOrAdmin(req.user, id);
  const user = await updateUserById(id, req.validated.body);
  res.status(200).json({ success: true, data: user });
});

export const deleteById = asyncHandler(async (req, res) => {
  const { id } = req.validated.params;
  assertSelfOrAdmin(req.user, id);
  await deleteUserById(id);
  res.status(204).end();
});
