import { Router } from 'express';
import {
  getUnreadNotificationsHandler,
  markNotificationsReadHandler,
  subscribePushHandler,
  testPushHandler,
  unsubscribePushHandler,
} from '../controllers/notification.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/unread', getUnreadNotificationsHandler);
router.post('/mark-read', markNotificationsReadHandler);
router.post('/subscribe', subscribePushHandler);
router.post('/unsubscribe', unsubscribePushHandler);
router.post('/test', testPushHandler);

export default router;
