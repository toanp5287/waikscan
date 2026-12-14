import { Router } from 'express';
import authRoutes from './auth.routes';
import scanRoutes from './scan.routes';
import squadRoutes from './squad.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'WalkScan API đang hoạt động bình thường.',
    data: { status: 'ok' },
  });
});

router.use('/auth', authRoutes);
router.use('/scan', scanRoutes);
router.use('/scans', scanRoutes);
router.use('/squads', squadRoutes);

export default router;
