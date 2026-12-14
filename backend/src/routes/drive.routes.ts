import { Router } from 'express';
import { streamDriveImage } from '../controllers/drive.controller';

const router = Router();

router.get('/image/:fileId', streamDriveImage);

export default router;
