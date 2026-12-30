import { Router } from 'express';
import { validate } from '../middlewares/validate.middleware.js';
import { requireAdmin, requireAuth } from '../middlewares/auth.middleware.js';
import { listUsersQuerySchema, updateUserSchema, userIdParamsSchema } from '../validators/auth.validator.js';
import { deleteById, getById, list, updateById } from '../controllers/user.controller.js';

const router = Router();

router.get('/', requireAuth, requireAdmin, validate({ query: listUsersQuerySchema }), list);
router.get('/:id', requireAuth, validate({ params: userIdParamsSchema }), getById);
router.patch('/:id', requireAuth, validate({ params: userIdParamsSchema, body: updateUserSchema }), updateById);
router.delete('/:id', requireAuth, validate({ params: userIdParamsSchema }), deleteById);

export default router;
