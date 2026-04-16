import { Router } from 'express';
import {
  createGoalHandler,
  getGoalHandler,
  listGoalsHandler,
  getLogsHandler,
  completeHumanTaskHandler,
} from '../controllers/goalController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.post('/', createGoalHandler);
router.get('/', listGoalsHandler);
router.get('/:id', getGoalHandler);
router.get('/:id/logs', getLogsHandler);
router.patch('/tasks/:taskId/complete', completeHumanTaskHandler);

export default router;
