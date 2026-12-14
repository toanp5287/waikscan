import { Router } from 'express';
import {
  getMe,
  googleCallback,
  googleCodeLogin,
  googleCredentialLogin,
  logoutHandler,
  redirectToGoogle,
} from '../controllers/auth.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

router.get('/google', redirectToGoogle);
router.get('/google/callback', googleCallback);
router.post('/google/code', googleCodeLogin);
router.post('/google/token', googleCredentialLogin);
router.post('/google/credential', googleCredentialLogin);
router.post('/logout', logoutHandler);
router.get('/me', authMiddleware, getMe);

export default router;
