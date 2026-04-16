import { Queue, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';
import { logger } from '../utils/logger.js';

export const TASK_QUEUE_NAME = 'task-execution';

export const redisConnection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

export const taskQueue = new Queue(TASK_QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: true,
    removeOnFail: 100,
  },
});

export const taskQueueEvents = new QueueEvents(TASK_QUEUE_NAME, {
  connection: redisConnection,
});

taskQueueEvents.on('completed', ({ jobId }) => {
  logger.debug(`Job ${jobId} completed`);
});
taskQueueEvents.on('failed', ({ jobId, failedReason }) => {
  logger.error(`Job ${jobId} failed: ${failedReason}`);
});
