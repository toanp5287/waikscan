import { Router } from 'express';
import {
  getMe,
  googleCodeLogin,
  logoutHandler,
} from '../controllers/auth.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

router.post('/google/code', googleCodeLogin);
router.post('/logout', logoutHandler);
router.get('/me', authMiddleware, getMe);

export default router;
