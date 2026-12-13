import { Router } from 'express';
import {
  createScanHandler,
  deleteScanHandler,
  getScansHandler,
} from '../controllers/scan.controller';
import {
  addCommentHandler,
  deleteCommentHandler,
  toggleReactionHandler,
} from '../controllers/scanSocial.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { uploadMiddleware } from '../middlewares/upload.middleware';

const router = Router();

router.use(authMiddleware);

router.post('/', uploadMiddleware.single('image'), createScanHandler);
router.get('/', getScansHandler);
router.delete('/:id', deleteScanHandler);

router.post('/:id/reactions', toggleReactionHandler);
router.post('/:id/comments', addCommentHandler);
router.delete('/:id/comments/:commentId', deleteCommentHandler);

export default router;
