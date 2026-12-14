import { Router } from 'express';
import {
  createSquadHandler,
  getSquadFeedHandler,
  getSquadInviteInfoHandler,
  getSquadsHandler,
  joinSquadHandler,
  leaveSquadHandler,
} from '../controllers/squad.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

// Endpoint công khai cho màn hình lời mời trước khi đăng nhập
router.get('/invite-info/:inviteCode', getSquadInviteInfoHandler);

router.use(authMiddleware);

router.get('/', getSquadsHandler);
router.post('/', createSquadHandler);
router.post('/join', joinSquadHandler);
router.get('/:id/feed', getSquadFeedHandler);
router.delete('/:id/leave', leaveSquadHandler);

export default router;
