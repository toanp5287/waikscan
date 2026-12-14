import { Router } from 'express';
import {
  getGoogleClientConfig,
  getMe,
  googleCallback,
  googleDirectLogin,
  redirectToGoogle,
} from '../controllers/auth.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

router.get('/google/config', getGoogleClientConfig);
router.post('/google/verify', googleDirectLogin);
router.post('/google', googleDirectLogin);
router.get('/google', redirectToGoogle);
router.get('/google/callback', googleCallback);
router.get('/me', authMiddleware, getMe);

export default router;
