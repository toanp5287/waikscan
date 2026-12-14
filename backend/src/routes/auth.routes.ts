import { Router } from 'express';
import {
  bridgeStatusHandler,
  getMe,
  googleCodeLogin,
  logoutHandler,
} from '../controllers/auth.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

router.post('/google/code', googleCodeLogin);
router.get('/bridge/status', bridgeStatusHandler);
router.post('/logout', logoutHandler);
router.get('/me', authMiddleware, getMe);

export default router;
