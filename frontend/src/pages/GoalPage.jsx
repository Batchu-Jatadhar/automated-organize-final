import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api.js';
import {
  ArrowLeft, Cpu, Bot, User, CheckCircle2, Clock, AlertTriangle,
  Loader2, Zap, BarChart2, DollarSign, Megaphone, Settings,
  ChevronDown, ChevronUp, RefreshCw, ExternalLink
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

const DEPT_CONFIG = {
  marketing: { icon: Megaphone, color: 'text-pink-400', bg: 'bg-pink-400/10', label: 'Marketing' },
  operations: { icon: Settings, color: 'text-blue-400', bg: 'bg-blue-400/10', label: 'Operations' },
  finance: { icon: DollarSign, color: 'text-success', bg: 'bg-success/10', label: 'Finance' },
  analytics: { icon: BarChart2, color: 'text-plasma', bg: 'bg-plasma/10', label: 'Analytics' },
};

const PRIORITY_CONFIG = {
  critical: 'bg-danger/20 text-danger',
  high: 'bg-warning/20 text-warning',
  medium: 'bg-accent/20 text-accent',
  low: 'bg-muted/20 text-muted',
};

const STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'text-muted', bg: 'bg-surface', dot: 'bg-muted' },
  in_progress: { label: 'In Progress', color: 'text-warning', bg: 'bg-warning/5', dot: 'bg-warning animate-pulse' },
  completed: { label: 'Done', color: 'text-success', bg: 'bg-success/5', dot: 'bg-success' },
  failed: { label: 'Failed', color: 'text-danger', bg: 'bg-danger/5', dot: 'bg-danger' },
  reassigned: { label: 'Reassigned', color: 'text-plasma', bg: 'bg-plasma/5', dot: 'bg-plasma' },
};

function TaskCard({ task, onComplete, goalId }) {
  const [expanded, setExpanded] = useState(false);
  const navigate = useNavigate();
  const dept = DEPT_CONFIG[task.department] || DEPT_CONFIG.operations;
  const DeptIcon = dept.icon;
  const sc = STATUS_CONFIG[task.status] || STATUS_CONFIG.pending;
  let result = null;
  try { result = task.result ? JSON.parse(task.result) : null; } catch {}

  const hasArtifact = task.assigned_to === 'ai' && task.status === 'completed' && result;

  return (
    <div className={`border border-border rounded-xl overflow-hidden transition-all ${sc.bg}`}>
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className={`w-8 h-8 rounded-lg ${dept.bg} flex items-center justify-center flex-shrink-0`}>
            <DeptIcon className={`w-4 h-4 ${dept.color}`} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-bright text-sm font-medium leading-snug">{task.title}</p>
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <span className={`badge ${PRIORITY_CONFIG[task.priority]}`}>{task.priority}</span>
              <span className={`badge bg-surface ${sc.color}`}>
                <span className={`status-dot ${sc.dot}`} />
                {sc.label}
              </span>
              <span className={`badge ${task.assigned_to === 'ai' ? 'bg-accent/10 text-accent' : 'bg-orange-400/10 text-orange-400'}`}>
                {task.assigned_to === 'ai' ? <Bot className="w-3 h-3" /> : <User className="w-3 h-3" />}
                {task.assigned_to === 'ai' ? 'AI Agent' : 'Human'}
              </span>
            </div>
          </div>
          <button onClick={() => setExpanded(!expanded)} className="text-muted hover:text-dim transition-colors">
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {/* View Artifact button for completed AI tasks */}
        {hasArtifact && (
          <button
            onClick={() => navigate(`/goal/${goalId}/artifact/${task.id}`)}
            className="mt-3 ml-11 text-xs font-display text-accent border border-accent/30 hover:bg-accent/10 px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" /> View Full Artifact Page
          </button>
        )}

        {task.assigned_to === 'human' && task.status === 'pending' && (
          <button
            onClick={() => onComplete(task.id)}
            className="mt-3 ml-11 text-xs font-display text-success border border-success/30 hover:bg-success/10 px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Mark Complete
          </button>
        )}
      </div>

      {expanded && (
        <div className="border-t border-border px-4 py-3 space-y-3">
          <p className="text-dim text-xs leading-relaxed">{task.description}</p>
          {task.deadline && (
            <p className="text-muted text-xs flex items-center gap-1.5">
              <Clock className="w-3 h-3" />
              Due: {format(new Date(task.deadline), 'MMM d, yyyy HH:mm')}
            </p>
          )}
          {result?.result && (
            <div className="bg-surface rounded-lg p-3">
              <p className="text-muted text-xs font-display uppercase tracking-wider mb-1">Agent Summary</p>
              <p className="text-dim text-xs leading-relaxed">{result.result}</p>
              {result.insights && <p className="text-plasma text-xs mt-2 italic">{result.insights}</p>}
            </div>
          )}
          {hasArtifact && (
            <button
              onClick={() => navigate(`/goal/${goalId}/artifact/${task.id}`)}
              className="w-full text-xs font-display text-accent border border-accent/30 hover:bg-accent/10 px-3 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open Full Artifact Page →
            </button>
          )}
          {task.assigned_to === 'human' && (
            <div className="bg-orange-400/5 border border-orange-400/20 rounded-lg p-3">
              <p className="text-orange-400 text-xs font-display mb-1">Human Action Required</p>
              <p className="text-dim text-xs">This task requires your input. Complete it manually and mark it done.</p>
            </div>
          )}
          {task.error && (
            <div className="bg-danger/5 border border-danger/20 rounded-lg p-3">
              <p className="text-danger text-xs">{task.error}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function LogEntry({ log }) {
  const [expanded, setExpanded] = useState(false);
  const isError = log.status === 'failed';

  return (
    <div className={`border-l-2 pl-4 py-2 ${isError ? 'border-danger/50' : 'border-border'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <span className={`font-display text-xs ${isError ? 'text-danger' : 'text-bright'}`}>
            {log.intent?.replace(/_/g, ' ')}
          </span>
          {log.agent_used && (
            <span className="ml-2 text-xs text-muted">via <span className="text-accent">{log.agent_used}</span></span>
          )}
          {log.duration_ms && (
            <span className="ml-2 text-xs text-muted">{log.duration_ms}ms</span>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-muted text-xs">{formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}</span>
          <button onClick={() => setExpanded(!expanded)} className="text-muted hover:text-dim">
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>
      {expanded && log.output && (
        <pre className="mt-2 text-xs text-dim bg-surface rounded-lg p-2 overflow-x-auto whitespace-pre-wrap break-all">
          {JSON.stringify(log.output, null, 2)}
        </pre>
      )}
    </div>
  );
}

export default function GoalPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [goal, setGoal] = useState(null);
  const [logs, setLogs] = useState([]);
  const [activeTab, setActiveTab] = useState('board');
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [goalRes, logsRes] = await Promise.all([
        api.get(`/goals/${id}`),
        api.get(`/goals/${id}/logs`),
      ]);
      setGoal(goalRes.data);
      setLogs(logsRes.data.logs || []);
    } catch {}
    setLoading(false);
  }, [id]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 4000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleCompleteTask = async (taskId) => {
    try {
      await api.patch(`/goals/tasks/${taskId}/complete`);
      await fetchData();
    } catch {}
  };

  if (loading) return (
    <div className="min-h-screen bg-night flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-accent animate-spin" />
    </div>
  );

  if (!goal) return (
    <div className="min-h-screen bg-night flex items-center justify-center">
      <p className="text-muted">Goal not found</p>
    </div>
  );

  const tasks = goal.tasks || [];
  const pending = tasks.filter(t => t.status === 'pending');
  const inProgress = tasks.filter(t => t.status === 'in_progress');
  const done = tasks.filter(t => t.status === 'completed' || t.status === 'failed');

  const deptGroups = {};
  tasks.forEach(t => {
    if (!deptGroups[t.department]) deptGroups[t.department] = [];
    deptGroups[t.department].push(t);
  });

  return (
    <div className="min-h-screen bg-night">
      <div className="fixed inset-0 opacity-[0.03]" style={{
        backgroundImage: 'linear-gradient(#6c63ff 1px, transparent 1px), linear-gradient(90deg, #6c63ff 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />

      <header className="border-b border-border bg-void/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate('/')} className="text-muted hover:text-bright transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/40 flex items-center justify-center">
            <Cpu className="w-4 h-4 text-accent" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-bright text-sm font-medium truncate">{goal.command}</p>
            <div className="flex items-center gap-2">
              <span className={`badge ${
                goal.status === 'completed' ? 'bg-success/10 text-success' :
                goal.status === 'failed' ? 'bg-danger/10 text-danger' :
                'bg-warning/10 text-warning'
              }`}>
                {goal.status}
              </span>
              <span className="text-muted text-xs">{tasks.length} tasks</span>
            </div>
          </div>
          <button onClick={fetchData} className="text-muted hover:text-dim transition-colors">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 relative z-10">
        {/* CEO Summary */}
        {goal.summary && (
          <div className="card mb-6 border-accent/20 bg-accent/5 animate-fade-in">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/40 flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-accent" />
              </div>
              <div>
                <p className="text-accent font-display text-xs uppercase tracking-wider mb-1">CEO Agent — Mission Brief</p>
                <p className="text-dim text-sm leading-relaxed">{goal.summary}</p>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 bg-surface border border-border rounded-lg p-1 mb-6 w-fit">
          {[
            { id: 'board', label: 'Task Board' },
            { id: 'org', label: 'Org View' },
            { id: 'logs', label: `Logs (${logs.length})` },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-1.5 text-xs font-display rounded-md transition-all ${
                activeTab === tab.id ? 'bg-accent text-white' : 'text-muted hover:text-dim'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Task Board */}
        {activeTab === 'board' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-in">
            {[
              { title: 'Pending', tasks: pending, color: 'text-muted', border: 'border-border' },
              { title: 'In Progress', tasks: inProgress, color: 'text-warning', border: 'border-warning/30' },
              { title: 'Done', tasks: done, color: 'text-success', border: 'border-success/30' },
            ].map(col => (
              <div key={col.title} className={`bg-surface border ${col.border} rounded-xl p-4`}>
                <div className="flex items-center justify-between mb-4">
                  <span className={`font-display text-xs uppercase tracking-wider ${col.color}`}>{col.title}</span>
                  <span className="text-xs text-muted bg-panel rounded-full px-2 py-0.5">{col.tasks.length}</span>
                </div>
                <div className="flex flex-col gap-3">
                  {col.tasks.map(task => (
                    <TaskCard key={task.id} task={task} onComplete={handleCompleteTask} goalId={id} />
                  ))}
                  {col.tasks.length === 0 && (
                    <p className="text-muted text-xs text-center py-6">No tasks</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Org View */}
        {activeTab === 'org' && (
          <div className="animate-fade-in">
            <div className="flex justify-center mb-6">
              <div className="card border-accent/40 bg-accent/5 flex items-center gap-3 w-fit">
                <div className="w-10 h-10 rounded-xl bg-accent/20 border border-accent/40 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="text-accent font-display text-xs">CEO AGENT</p>
                  <p className="text-muted text-xs">{tasks.length} tasks dispatched</p>
                </div>
              </div>
            </div>
            <div className="flex justify-center mb-6">
              <div className="w-px h-6 bg-border" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(deptGroups).map(([dept, deptTasks]) => {
                const cfg = DEPT_CONFIG[dept] || DEPT_CONFIG.operations;
                const DIcon = cfg.icon;
                const completed = deptTasks.filter(t => t.status === 'completed').length;
                const aiDone = deptTasks.filter(t => t.status === 'completed' && t.assigned_to === 'ai');
                return (
                  <div key={dept} className="card border-border hover:border-accent/20 transition-all">
                    <div className={`w-9 h-9 rounded-xl ${cfg.bg} flex items-center justify-center mb-3`}>
                      <DIcon className={`w-5 h-5 ${cfg.color}`} />
                    </div>
                    <p className={`font-display text-xs ${cfg.color} uppercase tracking-wider mb-1`}>{cfg.label}</p>
                    <p className="text-muted text-xs mb-3">{deptTasks.length} task{deptTasks.length !== 1 ? 's' : ''}</p>
                    <div className="w-full bg-surface rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          dept === 'marketing' ? 'bg-pink-400' :
                          dept === 'operations' ? 'bg-blue-400' :
                          dept === 'finance' ? 'bg-success' : 'bg-plasma'
                        }`}
                        style={{ width: deptTasks.length ? `${(completed / deptTasks.length) * 100}%` : '0%' }}
                      />
                    </div>
                    <p className="text-muted text-xs mt-1 mb-3">{completed}/{deptTasks.length} done</p>
                    {/* Artifact links */}
                    {aiDone.length > 0 && (
                      <div className="space-y-1">
                        {aiDone.map(t => (
                          <button
                            key={t.id}
                            onClick={() => navigate(`/goal/${id}/artifact/${t.id}`)}
                            className={`w-full text-left text-xs ${cfg.color} hover:underline flex items-center gap-1`}
                          >
                            <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                            <span className="truncate">View: {t.title}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="mt-2 flex flex-col gap-1.5">
                      {deptTasks.map(t => (
                        <div key={t.id} className="flex items-center gap-1.5">
                          <span className={`status-dot ${STATUS_CONFIG[t.status]?.dot || 'bg-muted'}`} />
                          <span className="text-dim text-xs truncate">{t.title}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Logs */}
        {activeTab === 'logs' && (
          <div className="card animate-fade-in">
            <p className="font-display text-xs text-muted uppercase tracking-wider mb-4">Execution Trace</p>
            {logs.length === 0 ? (
              <p className="text-muted text-sm text-center py-8">No logs yet</p>
            ) : (
              <div className="flex flex-col gap-3">
                {logs.map(log => <LogEntry key={log.id} log={log} />)}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
