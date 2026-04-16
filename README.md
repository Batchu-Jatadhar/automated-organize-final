# AI Autonomous Organization with Human Collaboration

A production-ready multi-agent system where a CEO AI agent decomposes goals into tasks, dispatches them to department AI agents or humans, and monitors execution via an event-driven queue architecture.

---

## Problem Statement

Organizations spend enormous time translating high-level strategy into actionable tasks across departments. This system automates that translation using AI agents while preserving meaningful human touchpoints — creating a hybrid autonomous organization.

---

## Solution

Submit a natural-language command (e.g., *"Organize a college hackathon for 200 students"*). The platform:

1. **CEO Agent** (Claude Sonnet) decomposes the goal into 4–6 structured tasks
2. Tasks are persisted to PostgreSQL and pushed to a **BullMQ queue**
3. **Two parallel workers** pick up AI tasks and invoke department agents (Marketing, Operations, Finance, Analytics)
4. **Human tasks** surface on the UI for manual completion
5. Every action is logged with timing, agent used, and I/O payload
6. The frontend auto-refreshes to show live task progress

---
<img width="1114" height="679" alt="image" src="https://github.com/user-attachments/assets/20f4c286-ce36-4125-8336-5ffa950619e8" />


## Architecture

```
User → POST /api/goals
         │
         ▼
    CEO Agent (Claude)
    Decomposes → 4-6 tasks
         │
         ▼
    PostgreSQL (persist) + BullMQ (queue)
         │
    ┌────┴────┐
    ▼         ▼
 Worker 1   Worker 2   (parallel, concurrency=4 each)
    │
    ▼
Department Agents (Marketing / Operations / Finance / Analytics)
    │
    ▼
Results → PostgreSQL → action_logs table
    │
    ▼
Frontend (React) — polls every 4s for live updates
```

### Key Architectural Decisions

| Concern | Decision | Reason |
|---|---|---|
| Heavy task execution | Queue-based (BullMQ) | Non-blocking API, durable jobs |
| Parallel processing | 2 workers × concurrency 4 | Demonstrates parallel execution |
| AI invocation | Anthropic SDK (Haiku for dept agents) | Cost-efficient at task level |
| Human tasks | Stay `pending`, marked via UI | True human-in-the-loop |
| Observability | `action_logs` table + Winston | Full audit trail with timing |
| Auth | JWT access + refresh tokens | Industry standard, stateless |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js 20, Express 4 |
| Queue | Redis 7 + BullMQ 5 |
| Database | PostgreSQL 15 |
| AI | Anthropic Claude (Sonnet 4 for CEO, Haiku for agents) |
| Frontend | React 18, Vite 5, Tailwind CSS 3 |
| Containerization | Docker + Docker Compose |
| Auth | JWT (access + refresh) |
| Logging | Winston (JSON in prod) |

---

## Setup Instructions

### Prerequisites
- Docker & Docker Compose installed
- An Anthropic API key ([get one here](https://console.anthropic.com))

### 1. Clone & configure

```bash
git clone <repo>
cd ai-org
```

Edit `backend/.env` and set your Anthropic API key:

```env
ANTHROPIC_API_KEY=sk-ant-...
JWT_SECRET=change_this_to_a_long_random_string
JWT_REFRESH_SECRET=change_this_to_another_long_random_string
```

### 2. Run with Docker Compose

```bash
docker-compose up --build
```

This starts:
- `postgres` — database on port 5432
- `redis` — queue broker on port 6379
- `backend` — API server on port 4000
- `worker` + `worker2` — two parallel task workers
- `frontend` — React UI on port 3000

### 3. Open the app

Navigate to **http://localhost:3000**

Default admin credentials: `admin@aiorg.com` / `password`

---

## How to Run (Local Dev)

```bash
# Terminal 1 — Start infrastructure
docker-compose up postgres redis

# Terminal 2 — Backend
cd backend && npm install && npm run dev

# Terminal 3 — Worker 1
cd backend && WORKER_ID=worker-1 npm run worker

# Terminal 4 — Worker 2
cd backend && WORKER_ID=worker-2 npm run worker

# Terminal 5 — Frontend
cd frontend && npm install && npm run dev
```

---

## API Reference

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | ❌ | Register user |
| POST | `/api/auth/login` | ❌ | Get tokens |
| POST | `/api/auth/refresh` | ❌ | Refresh access token |
| GET | `/api/auth/me` | ✅ | Get current user |
| POST | `/api/goals` | ✅ | Submit a command |
| GET | `/api/goals` | ✅ | List user's goals |
| GET | `/api/goals/:id` | ✅ | Goal + all tasks |
| GET | `/api/goals/:id/logs` | ✅ | Execution logs |
| PATCH | `/api/goals/tasks/:id/complete` | ✅ | Complete human task |

---

## Database Schema

```sql
users          — id, email, password_hash, name, role
goals          — id, user_id, command, status, summary
tasks          — id, goal_id, title, department, assigned_to, status, priority, deadline, result
action_logs    — id, goal_id, task_id, intent, agent_used, input, output, status, duration_ms
```

---

## Agent Prompts

**CEO Agent** (claude-sonnet-4-5): Receives a high-level goal and returns structured JSON with 4–6 tasks including department assignment, priority, deadline, and whether AI or human should execute.

**Department Agents** (claude-haiku-4-5): Specialized agents for Marketing, Operations, Finance, and Analytics. Each receives a task title + description and returns domain-specific output (content, schedules, budgets, KPIs).

---

## Project Structure

```
ai-org/
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── Dockerfile.worker
│   ├── src/
│   │   ├── server.js           # Express app
│   │   ├── agents/
│   │   │   ├── ceoAgent.js     # Goal decomposition
│   │   │   └── departmentAgents.js
│   │   ├── workers/
│   │   │   └── taskWorker.js   # BullMQ worker
│   │   ├── queue/
│   │   │   └── taskQueue.js    # Redis + BullMQ setup
│   │   ├── services/
│   │   │   ├── goalService.js
│   │   │   └── authService.js
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── db/
│   │   └── utils/
│   └── db/
│       └── init.sql
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    └── src/
        ├── pages/
        │   ├── LoginPage.jsx
        │   ├── DashboardPage.jsx
        │   └── GoalPage.jsx    # Task board + Org view + Logs
        ├── hooks/
        └── utils/
```

---

## Security

- JWT access tokens (15m expiry) + refresh tokens (7d)
- Passwords hashed with bcrypt (cost factor 10)
- RBAC middleware (`admin` / `user` roles)
- All credentials via environment variables
- Users can only access their own goals/tasks
