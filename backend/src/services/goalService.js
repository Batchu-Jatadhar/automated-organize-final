import { v4 as uuidv4 } from 'uuid';
import { ceoAgent } from '../agents/ceoAgent.js';
import { taskQueue } from '../queue/taskQueue.js';
import { query } from '../db/pool.js';
import { logger } from '../utils/logger.js';

const DEADLINE_BUFFER_MS = (hours) => hours * 60 * 60 * 1000;

export const createGoal = async ({ command, userId, requestId }) => {
  const start = Date.now();

  // Create goal record
  const { rows: goalRows } = await query(
    `INSERT INTO goals (user_id, command, status) VALUES ($1, $2, 'processing') RETURNING *`,
    [userId, command]
  );
  const goal = goalRows[0];

  // Log CEO agent invocation
  await query(
    `INSERT INTO action_logs (user_id, goal_id, request_id, intent, agent_used, input, status, worker_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [userId, goal.id, requestId, 'goal_decomposition', 'ceo_agent',
     JSON.stringify({ command }), 'processing', 'api-server']
  );

  // CEO agent decomposes goal
  const ceoResult = await ceoAgent(command, requestId);
  const ceoDuration = Date.now() - start;

  // Update CEO agent log
  await query(
    `INSERT INTO action_logs (user_id, goal_id, request_id, intent, agent_used, input, output, status, duration_ms, worker_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [userId, goal.id, requestId, 'goal_decomposition_complete', 'ceo_agent',
     JSON.stringify({ command }),
     JSON.stringify({ summary: ceoResult.summary, taskCount: ceoResult.tasks.length }),
     'completed', ceoDuration, 'api-server']
  );

  // Update goal summary
  await query(
    `UPDATE goals SET summary = $1, status = 'in_progress' WHERE id = $2`,
    [ceoResult.summary, goal.id]
  );

  // Create tasks and queue them
  const tasks = [];
  for (const taskDef of ceoResult.tasks) {
    const deadline = new Date(Date.now() + DEADLINE_BUFFER_MS(taskDef.deadline_hours || 24));

    const { rows: taskRows } = await query(
      `INSERT INTO tasks (goal_id, title, description, assigned_to, department, agent_type, status, priority, deadline)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [
        goal.id, taskDef.title, taskDef.description,
        taskDef.assigned_to, taskDef.department, taskDef.agent_type,
        'pending', taskDef.priority, deadline,
      ]
    );
    const task = taskRows[0];
    tasks.push(task);

    // Queue the task job
    await taskQueue.add(
      `${taskDef.department}-task`,
      { taskId: task.id, goalId: goal.id, userId, requestId, task: taskRows[0] },
      {
        priority: { critical: 1, high: 2, medium: 3, low: 4 }[taskDef.priority] || 3,
        jobId: `task-${task.id}`,
      }
    );

    logger.info('Task queued', { taskId: task.id, department: taskDef.department, assigned: taskDef.assigned_to });
  }

  logger.info('Goal created and tasks queued', {
    goalId: goal.id, taskCount: tasks.length, requestId,
  });

  return { goal: { ...goal, summary: ceoResult.summary }, tasks, ceoSummary: ceoResult.summary };
};

export const getGoal = async (goalId, userId) => {
  const { rows: goals } = await query(
    `SELECT g.*, 
       json_agg(t.* ORDER BY t.created_at) as tasks
     FROM goals g
     LEFT JOIN tasks t ON t.goal_id = g.id
     WHERE g.id = $1 AND g.user_id = $2
     GROUP BY g.id`,
    [goalId, userId]
  );
  return goals[0];
};

export const getUserGoals = async (userId, limit = 20) => {
  const { rows } = await query(
    `SELECT g.*, 
       COUNT(t.id) as task_count,
       COUNT(t.id) FILTER (WHERE t.status = 'completed') as completed_count
     FROM goals g
     LEFT JOIN tasks t ON t.goal_id = g.id
     WHERE g.user_id = $1
     GROUP BY g.id
     ORDER BY g.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return rows;
};

export const getGoalLogs = async (goalId, userId) => {
  const { rows } = await query(
    `SELECT al.* FROM action_logs al
     JOIN goals g ON g.id = al.goal_id
     WHERE al.goal_id = $1 AND g.user_id = $2
     ORDER BY al.created_at ASC`,
    [goalId, userId]
  );
  return rows;
};

export const completeHumanTask = async (taskId, userId) => {
  const { rows } = await query(
    `UPDATE tasks SET status = 'completed', updated_at = NOW()
     WHERE id = $1 RETURNING *`,
    [taskId]
  );
  if (!rows[0]) throw new Error('Task not found');

  await query(
    `INSERT INTO action_logs (user_id, task_id, goal_id, intent, agent_used, input, output, status, worker_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [userId, taskId, rows[0].goal_id, 'human_task_completed', 'human',
     JSON.stringify({ taskId }), JSON.stringify({ status: 'completed' }), 'completed', 'human']
  );

  // Check if goal is now complete
  const { rows: check } = await query(
    `SELECT COUNT(*) FILTER (WHERE status NOT IN ('completed', 'failed')) as remaining
     FROM tasks WHERE goal_id = $1`,
    [rows[0].goal_id]
  );

  if (parseInt(check[0].remaining) === 0) {
    await query(`UPDATE goals SET status = 'completed' WHERE id = $1`, [rows[0].goal_id]);
  }

  return rows[0];
};
