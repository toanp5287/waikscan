import { Router } from 'express';
import {
  getMe,
  googleCallback,
  redirectToGoogle,
} from '../controllers/auth.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

router.get('/google', redirectToGoogle);
router.get('/google/callback', googleCallback);
router.get('/me', authMiddleware, getMe);

export default router;
