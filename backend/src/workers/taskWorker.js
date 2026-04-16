import 'dotenv/config';
import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import { TASK_QUEUE_NAME } from '../queue/taskQueue.js';
import { runDepartmentAgent } from '../agents/departmentAgents.js';
import { query } from '../db/pool.js';
import { logger } from '../utils/logger.js';

const WORKER_ID = process.env.WORKER_ID || 'worker-1';
const CONCURRENCY = parseInt(process.env.WORKER_CONCURRENCY || '4', 10);

const connection = new IORedis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

const logAction = async ({ goalId, taskId, userId, requestId, intent, agentUsed, input, output, status, durationMs }) => {
  try {
    await query(
      `INSERT INTO action_logs (goal_id, task_id, user_id, request_id, intent, agent_used, tool_used, input, output, status, duration_ms, worker_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [goalId, taskId, userId, requestId, intent, agentUsed, 'ai_inference',
       JSON.stringify(input), JSON.stringify(output), status, durationMs, WORKER_ID]
    );
  } catch (err) {
    logger.error('Failed to write action log', { error: err.message });
  }
};

const processTask = async (job) => {
  const { taskId, goalId, userId, requestId, task } = job.data;
  const start = Date.now();

  logger.info('Worker processing task', { worker: WORKER_ID, taskId, jobId: job.id });

  // Idempotency: verify lock/status atomically
  const { rows: lockCheck } = await query(
    `UPDATE tasks SET status = 'in_progress', updated_at = NOW() 
     WHERE id = $1 AND status IN ('pending', 'failed')
     RETURNING id`,
    [taskId]
  );

  if (lockCheck.length === 0) {
    logger.info('Idempotency guard: task already locked, completed, or missing', { taskId });
    return { status: 'skipped', reason: 'idempotency_guard' };
  }

  try {
    if (task.assigned_to === 'human') {
      // Human tasks stay pending - just log the assignment
      await query(
        `UPDATE tasks SET status = 'pending', updated_at = NOW() WHERE id = $1`,
        [taskId]
      );
      await logAction({
        goalId, taskId, userId, requestId,
        intent: 'human_task_assigned',
        agentUsed: 'human',
        input: { task: task.title },
        output: { message: 'Awaiting human action', assigned_to: 'human' },
        status: 'pending',
        durationMs: Date.now() - start,
      });
      return { status: 'pending', message: 'Human task awaiting action' };
    }

    // AI task execution
    const result = await runDepartmentAgent(task.agent_type, task, requestId);
    const duration = Date.now() - start;

    // Store result and mark complete
    await query(
      `UPDATE tasks SET status = 'completed', result = $1, updated_at = NOW() WHERE id = $2`,
      [JSON.stringify(result), taskId]
    );

    await logAction({
      goalId, taskId, userId, requestId,
      intent: `execute_${task.department}_task`,
      agentUsed: task.agent_type,
      input: { title: task.title, description: task.description },
      output: result,
      status: 'completed',
      durationMs: duration,
    });

    // Check if all tasks for goal are done
    const { rows } = await query(
      `SELECT COUNT(*) FILTER (WHERE status NOT IN ('completed', 'pending')) as active,
              COUNT(*) FILTER (WHERE status = 'completed') as done,
              COUNT(*) as total
       FROM tasks WHERE goal_id = $1`,
      [goalId]
    );

    if (parseInt(rows[0].active) === 0) {
      await query(
        `UPDATE goals SET status = 'completed', updated_at = NOW() WHERE id = $1`,
        [goalId]
      );
      logger.info('Goal completed', { goalId });
    }

    logger.info('Task completed', { worker: WORKER_ID, taskId, duration });
    return result;
  } catch (err) {
    const duration = Date.now() - start;
    logger.error('Task execution failed', { worker: WORKER_ID, taskId, error: err.message });

    await query(
      `UPDATE tasks SET status = 'failed', error = $1, updated_at = NOW() WHERE id = $2`,
      [err.message, taskId]
    );

    await logAction({
      goalId, taskId, userId, requestId,
      intent: 'task_execution_failed',
      agentUsed: task.agent_type,
      input: { task: task.title },
      output: { error: err.message },
      status: 'failed',
      durationMs: duration,
    });

    throw err;
  }
};

const worker = new Worker(TASK_QUEUE_NAME, processTask, {
  connection,
  concurrency: CONCURRENCY,
});

worker.on('ready', () => {
  logger.info(`Worker ${WORKER_ID} ready`, { concurrency: CONCURRENCY, queue: TASK_QUEUE_NAME });
});

worker.on('completed', (job) => {
  logger.info('Job completed', { worker: WORKER_ID, jobId: job.id });
});

worker.on('failed', (job, err) => {
  logger.error('Job failed', { worker: WORKER_ID, jobId: job?.id, error: err.message });
});

worker.on('error', (err) => {
  logger.error('Worker error', { worker: WORKER_ID, error: err.message });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('Worker shutting down gracefully');
  await worker.close();
  process.exit(0);
});

logger.info(`Worker ${WORKER_ID} started`, { queue: TASK_QUEUE_NAME, concurrency: CONCURRENCY });
