import OpenAI from 'openai';
import { logger } from '../utils/logger.js';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const CEO_SYSTEM_PROMPT = `You are the CEO Agent of an AI-driven autonomous organization. Your job is to receive a high-level goal and decompose it into specific, actionable tasks for different departments.

You must respond ONLY with valid JSON matching this exact structure:
{
  "summary": "Brief description of the overall plan",
  "tasks": [
    {
      "title": "Task title (concise)",
      "description": "Detailed description of what needs to be done",
      "department": "marketing|operations|finance|analytics",
      "agent_type": "marketing_agent|operations_agent|finance_agent|analytics_agent",
      "assigned_to": "ai|human",
      "priority": "low|medium|high|critical",
      "deadline_hours": 24,
      "rationale": "Why this task is needed"
    }
  ]
}

Rules:
- Generate 4-6 tasks, one per department typically
- Assign almost all tasks to AI, keep human tasks strictly minimal
- Marketing handles promotion/content (must ALWAYS be assigned to AI)
- Operations handles logistics/scheduling
- Finance handles budget/cost
- Analytics handles metrics/KPIs
- Set realistic deadlines in hours
- Human tasks: STRICTLY limited to factual operational inputs (e.g., venue, time, dates, sponsors). Humans should NEVER do content creation or social media.
- AI tasks: ALL content creation (including poster generation, social media copywriting), data analysis, scheduling, estimation, budgeting.
- Response must be pure JSON, no markdown`;

export const ceoAgent = async (command, requestId) => {
  const start = Date.now();
  logger.info('CEO Agent processing command', { command, requestId });

  try {
    const response = await client.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: CEO_SYSTEM_PROMPT },
        { role: 'user', content: `Goal: ${command}` }
      ],
      response_format: { type: "json_object" }
    });

    const rawText = response.choices[0].message.content.trim();
    const parsed = JSON.parse(rawText);
    const duration = Date.now() - start;

    logger.info('CEO Agent completed', {
      requestId,
      taskCount: parsed.tasks?.length,
      duration,
    });

    return { ...parsed, duration };
  } catch (err) {
    logger.error('CEO Agent failed', { requestId, error: err.message });
    throw err;
  }
};
