import { Router } from 'express';
import { dailyWorkoutReminderCronHandler } from '../controllers/notification.controller';

const router = Router();

router.post('/daily-workout-reminder', dailyWorkoutReminderCronHandler);

export default router;
