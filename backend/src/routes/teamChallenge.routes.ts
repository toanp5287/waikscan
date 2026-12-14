import { Router } from 'express';
import {
  createTeamChallengeHandler,
  deleteTeamChallengeHandler,
  getTeamChallengesHandler,
} from '../controllers/teamChallenge.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const router = Router({ mergeParams: true });

router.use(authMiddleware);

router.get('/', getTeamChallengesHandler);
router.post('/', createTeamChallengeHandler);
router.delete('/:challengeId', deleteTeamChallengeHandler);

export default router;
