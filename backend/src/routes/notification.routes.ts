import { Router } from 'express';
import {
  subscribePushHandler,
  testPushHandler,
  unsubscribePushHandler,
} from '../controllers/notification.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.post('/subscribe', subscribePushHandler);
router.post('/unsubscribe', unsubscribePushHandler);
router.post('/test', testPushHandler);

export default router;
