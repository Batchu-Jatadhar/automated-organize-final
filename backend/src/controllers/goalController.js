import * as goalService from '../services/goalService.js';
import { AppError } from '../middleware/errorHandler.js';

export const createGoalHandler = async (req, res, next) => {
  try {
    const { command } = req.body;
    if (!command?.trim()) throw new AppError('Command is required', 400);

    const result = await goalService.createGoal({
      command: command.trim(),
      userId: req.user.id,
      requestId: req.requestId,
    });
    res.status(201).json(result);
  } catch (err) { next(err); }
};

export const getGoalHandler = async (req, res, next) => {
  try {
    const goal = await goalService.getGoal(req.params.id, req.user.id);
    if (!goal) throw new AppError('Goal not found', 404);
    res.json(goal);
  } catch (err) { next(err); }
};

export const listGoalsHandler = async (req, res, next) => {
  try {
    const goals = await goalService.getUserGoals(req.user.id);
    res.json({ goals });
  } catch (err) { next(err); }
};

export const getLogsHandler = async (req, res, next) => {
  try {
    const logs = await goalService.getGoalLogs(req.params.id, req.user.id);
    res.json({ logs });
  } catch (err) { next(err); }
};

export const completeHumanTaskHandler = async (req, res, next) => {
  try {
    const task = await goalService.completeHumanTask(req.params.taskId, req.user.id);
    res.json({ task });
  } catch (err) { next(err); }
};
