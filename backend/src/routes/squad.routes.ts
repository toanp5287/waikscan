import { Router } from 'express';
import {
  createSquadHandler,
  getSquadFeedHandler,
  getSquadsHandler,
  joinSquadHandler,
  leaveSquadHandler,
} from '../controllers/squad.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/', getSquadsHandler);
router.post('/', createSquadHandler);
router.post('/join', joinSquadHandler);
router.get('/:id/feed', getSquadFeedHandler);
router.delete('/:id/leave', leaveSquadHandler);

export default router;
