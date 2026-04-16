/**
 * In-memory store replacing PostgreSQL.
 * Stores users, goals, tasks, action_logs in Maps.
 * Admin account is seeded lazily on first query.
 */
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

const tables = {
  users: new Map(),
  goals: new Map(),
  tasks: new Map(),
  action_logs: new Map(),
};

// Seed admin user synchronously (bcryptjs hashSync is safe here)
const adminId = uuidv4();
const adminHash = bcrypt.hashSync('password', 10);
tables.users.set(adminId, {
  id: adminId,
  email: 'admin@aiorg.com',
  password_hash: adminHash,
  name: 'Admin User',
  role: 'admin',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

function now() {
  return new Date().toISOString();
}

/**
 * Minimal SQL query emulator.
 * Only handles the exact shapes of queries used in this codebase.
 */
export async function query(sql, params = []) {
  const s = sql.replace(/\s+/g, ' ').trim();

  // ── Users ──────────────────────────────────────────────────────────────

  if (/^SELECT id FROM users WHERE email/i.test(s)) {
    const rows = [...tables.users.values()].filter(u => u.email === params[0]);
    return { rows, rowCount: rows.length };
  }

  if (/^SELECT id, email, role, name FROM users WHERE/i.test(s)) {
    const user = tables.users.get(params[0]);
    const rows = user ? [{ id: user.id, email: user.email, role: user.role, name: user.name }] : [];
    return { rows, rowCount: rows.length };
  }

  if (/^SELECT id, email, password_hash, name, role FROM users WHERE email/i.test(s)) {
    const rows = [...tables.users.values()].filter(u => u.email === params[0]);
    return { rows, rowCount: rows.length };
  }

  if (/^INSERT INTO users/i.test(s)) {
    const id = uuidv4();
    const [email, password_hash, name, role] = params;
    const user = { id, email, password_hash, name: name || null, role: role || 'user', created_at: now(), updated_at: now() };
    tables.users.set(id, user);
    return { rows: [{ id, email, name: user.name, role: user.role }], rowCount: 1 };
  }

  // ── Goals ──────────────────────────────────────────────────────────────

  if (/^INSERT INTO goals/i.test(s)) {
    const id = uuidv4();
    const [user_id, command] = params;
    const goal = { id, user_id, command, status: 'processing', summary: null, created_at: now(), updated_at: now() };
    tables.goals.set(id, goal);
    return { rows: [goal], rowCount: 1 };
  }

  if (/^UPDATE goals SET summary/i.test(s)) {
    const [summary, id] = params;
    const goal = tables.goals.get(id);
    if (goal) { goal.summary = summary; goal.status = 'in_progress'; goal.updated_at = now(); }
    return { rows: [], rowCount: goal ? 1 : 0 };
  }

  if (/^UPDATE goals SET status = 'completed'/i.test(s)) {
    const goal = tables.goals.get(params[0]);
    if (goal) { goal.status = 'completed'; goal.updated_at = now(); }
    return { rows: [], rowCount: goal ? 1 : 0 };
  }

  // SELECT g.*, json_agg(t.*) – single goal with tasks
  if (/^SELECT g\.\*, json_agg/i.test(s)) {
    const [goalId, userId] = params;
    const goal = tables.goals.get(goalId);
    if (!goal || goal.user_id !== userId) return { rows: [], rowCount: 0 };
    const tasks = [...tables.tasks.values()]
      .filter(t => t.goal_id === goalId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    return { rows: [{ ...goal, tasks: tasks.length ? tasks : [null] }], rowCount: 1 };
  }

  // SELECT g.*, COUNT(t.id) – list user goals
  if (/^SELECT g\.\*, COUNT\(t\.id\)/i.test(s)) {
    const [userId, limit] = params;
    const goals = [...tables.goals.values()]
      .filter(g => g.user_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, parseInt(limit) || 20);
    const result = goals.map(g => {
      const tasks = [...tables.tasks.values()].filter(t => t.goal_id === g.id);
      return {
        ...g,
        task_count: String(tasks.length),
        completed_count: String(tasks.filter(t => t.status === 'completed').length),
      };
    });
    return { rows: result, rowCount: result.length };
  }

  // ── Tasks ──────────────────────────────────────────────────────────────

  if (/^INSERT INTO tasks/i.test(s)) {
    const id = uuidv4();
    const [goal_id, title, description, assigned_to, department, agent_type, status, priority, deadline] = params;
    const deadlineStr = deadline instanceof Date ? deadline.toISOString() : deadline;
    const task = {
      id, goal_id, title, description, assigned_to, department,
      agent_type, status, priority, deadline: deadlineStr,
      result: null, error: null, retry_count: 0, created_at: now(), updated_at: now()
    };
    tables.tasks.set(id, task);
    return { rows: [task], rowCount: 1 };
  }

  if (/^UPDATE tasks SET status = 'in_progress'/i.test(s)) {
    const task = tables.tasks.get(params[0]);
    if (task) { task.status = 'in_progress'; task.updated_at = now(); }
    return { rows: [], rowCount: task ? 1 : 0 };
  }

  if (/^UPDATE tasks SET status = 'pending', updated_at/i.test(s)) {
    const task = tables.tasks.get(params[0]);
    if (task) { task.status = 'pending'; task.updated_at = now(); }
    return { rows: [], rowCount: task ? 1 : 0 };
  }

  if (/^UPDATE tasks SET status = 'completed', result/i.test(s)) {
    const [result, id] = params;
    const task = tables.tasks.get(id);
    if (task) { task.status = 'completed'; task.result = result; task.updated_at = now(); }
    return { rows: [], rowCount: task ? 1 : 0 };
  }

  if (/^UPDATE tasks SET status = 'failed', error/i.test(s)) {
    const [error, id] = params;
    const task = tables.tasks.get(id);
    if (task) { task.status = 'failed'; task.error = error; task.updated_at = now(); }
    return { rows: [], rowCount: task ? 1 : 0 };
  }

  // UPDATE tasks SET status = 'completed', updated_at = NOW() WHERE id = $1 RETURNING *
  if (/^UPDATE tasks SET status = 'completed', updated_at/i.test(s)) {
    const task = tables.tasks.get(params[0]);
    if (task) { task.status = 'completed'; task.updated_at = now(); }
    return { rows: task ? [task] : [], rowCount: task ? 1 : 0 };
  }

  // COUNT remaining / active tasks for a goal
  if (/^SELECT COUNT\(\*\) FILTER.*FROM tasks WHERE goal_id/i.test(s)) {
    const tasks = [...tables.tasks.values()].filter(t => t.goal_id === params[0]);
    const remaining = tasks.filter(t => !['completed', 'failed'].includes(t.status)).length;
    const active = tasks.filter(t => !['completed', 'pending'].includes(t.status)).length;
    const done = tasks.filter(t => t.status === 'completed').length;
    const total = tasks.length;
    return { rows: [{ remaining: String(remaining), active: String(active), done: String(done), total: String(total) }], rowCount: 1 };
  }

  // ── Action Logs ────────────────────────────────────────────────────────

  if (/^INSERT INTO action_logs/i.test(s)) {
    const id = uuidv4();
    let log;
    if (params.length === 8) {
      const [user_id, goal_id, request_id, intent, agent_used, input, status, worker_id] = params;
      log = { id, user_id, goal_id, task_id: null, request_id, intent, agent_used, tool_used: null, input, output: null, status, duration_ms: null, worker_id, created_at: now() };
    } else if (params.length === 10) {
      const [user_id, goal_id, request_id, intent, agent_used, input, output, status, duration_ms, worker_id] = params;
      log = { id, user_id, goal_id, task_id: null, request_id, intent, agent_used, tool_used: null, input, output, status, duration_ms, worker_id, created_at: now() };
    } else if (params.length === 9) {
      const [user_id, task_id, goal_id, intent, agent_used, input, output, status, worker_id] = params;
      log = { id, user_id, goal_id, task_id, request_id: null, intent, agent_used, tool_used: null, input, output, status, duration_ms: null, worker_id, created_at: now() };
    } else {
      // 12-param worker shape
      const [goal_id, task_id, user_id, request_id, intent, agent_used, tool_used, input, output, status, duration_ms, worker_id] = params;
      log = { id, user_id, goal_id, task_id, request_id, intent, agent_used, tool_used, input, output, status, duration_ms, worker_id, created_at: now() };
    }
    tables.action_logs.set(id, log);
    return { rows: [log], rowCount: 1 };
  }

  if (/^SELECT al\.\* FROM action_logs/i.test(s)) {
    const [goalId, userId] = params;
    const goal = tables.goals.get(goalId);
    if (!goal || goal.user_id !== userId) return { rows: [], rowCount: 0 };
    const logs = [...tables.action_logs.values()]
      .filter(l => l.goal_id === goalId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    return { rows: logs, rowCount: logs.length };
  }

  console.warn('[memoryStore] Unhandled query:', s.slice(0, 120));
  return { rows: [], rowCount: 0 };
}

export const getClient = () => {
  throw new Error('getClient() not supported in memory mode');
};

export default { query, getClient };
