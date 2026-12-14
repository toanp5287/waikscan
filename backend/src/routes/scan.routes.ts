import { Router } from 'express';
import {
  analyzeScanHandler,
  createScanHandler,
  deleteScanHandler,
  getScansHandler,
  updateScanHandler,
  uploadOriginalScanImageHandler,
} from '../controllers/scan.controller';
import {
  addCommentHandler,
  deleteCommentHandler,
  toggleReactionHandler,
} from '../controllers/scanSocial.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import {
  uploadMiddleware,
  uploadOriginalMiddleware,
} from '../middlewares/upload.middleware';

const router = Router();

router.use(authMiddleware);

router.post('/analyze', uploadMiddleware.single('image'), analyzeScanHandler);
router.post(
  '/upload-original',
  uploadOriginalMiddleware.single('image'),
  uploadOriginalScanImageHandler
);
router.post('/', uploadMiddleware.single('image'), createScanHandler);
router.get('/', getScansHandler);
router.patch('/:id', updateScanHandler);
router.delete('/:id', deleteScanHandler);

router.post('/:id/reactions', toggleReactionHandler);
router.post('/:id/comments', addCommentHandler);
router.delete('/:id/comments/:commentId', deleteCommentHandler);

export default router;
