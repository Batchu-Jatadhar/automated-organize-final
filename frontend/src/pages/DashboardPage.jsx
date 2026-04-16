import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import api from '../utils/api.js';
import { Cpu, LogOut, Send, ChevronRight, Clock, CheckCircle2, Loader2, AlertTriangle, Zap } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const EXAMPLE_COMMANDS = [
  'Organize a college hackathon for 200 students',
  'Launch a new SaaS product marketing campaign',
  'Plan a company offsite retreat for 50 people',
  'Build a community fundraiser event',
];

const statusConfig = {
  processing: { icon: Loader2, color: 'text-plasma', bg: 'bg-plasma/10', label: 'Processing', spin: true },
  in_progress: { icon: Zap, color: 'text-warning', bg: 'bg-warning/10', label: 'In Progress' },
  completed: { icon: CheckCircle2, color: 'text-success', bg: 'bg-success/10', label: 'Completed' },
  failed: { icon: AlertTriangle, color: 'text-danger', bg: 'bg-danger/10', label: 'Failed' },
};

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [command, setCommand] = useState('');
  const [goals, setGoals] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchGoals = async () => {
    try {
      const { data } = await api.get('/goals');
      setGoals(data.goals || []);
    } catch {}
  };

  useEffect(() => {
    fetchGoals();
    const interval = setInterval(fetchGoals, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!command.trim()) return;
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/goals', { command });
      setCommand('');
      navigate(`/goal/${data.goal.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit command');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-night">
      {/* Background grid */}
      <div className="fixed inset-0 opacity-[0.03]" style={{
        backgroundImage: 'linear-gradient(#6c63ff 1px, transparent 1px), linear-gradient(90deg, #6c63ff 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />

      {/* Header */}
      <header className="border-b border-border bg-void/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/40 flex items-center justify-center">
              <Cpu className="w-4 h-4 text-accent" />
            </div>
            <span className="font-display text-sm text-bright">AI<span className="text-accent">ORG</span></span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted font-display">{user?.name || user?.email}</span>
            <button onClick={logout} className="text-muted hover:text-danger transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-10 relative z-10">
        {/* Hero command input */}
        <div className="mb-12 animate-fade-in">
          <h1 className="font-display text-3xl text-bright mb-2">
            Command the <span className="text-accent">Organization</span>
          </h1>
          <p className="text-muted text-sm mb-8">Give a high-level goal. The CEO agent will decompose it into tasks and dispatch agents.</p>

          <form onSubmit={handleSubmit} className="flex gap-3">
            <input
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder="e.g. Organize a college hackathon for 200 students..."
              className="input-field flex-1 text-base"
              disabled={submitting}
            />
            <button type="submit" disabled={submitting || !command.trim()} className="btn-primary flex items-center gap-2 whitespace-nowrap">
              {submitting
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Dispatching</>
                : <><Send className="w-4 h-4" /> Execute</>}
            </button>
          </form>

          {error && (
            <p className="text-danger text-xs mt-2 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />{error}
            </p>
          )}

          {/* Example commands */}
          <div className="flex flex-wrap gap-2 mt-4">
            {EXAMPLE_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                onClick={() => setCommand(cmd)}
                className="text-xs text-muted hover:text-dim border border-border hover:border-accent/40 rounded-full px-3 py-1.5 transition-all"
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>

        {/* Goals list */}
        <div>
          <h2 className="font-display text-xs text-muted uppercase tracking-widest mb-4">
            Mission History {goals.length > 0 && <span className="text-accent">({goals.length})</span>}
          </h2>

          {goals.length === 0 ? (
            <div className="card text-center py-16">
              <Cpu className="w-10 h-10 text-border mx-auto mb-3" />
              <p className="text-muted text-sm">No missions yet. Issue your first command above.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {goals.map((goal) => {
                const sc = statusConfig[goal.status] || statusConfig.processing;
                const Icon = sc.icon;
                return (
                  <button
                    key={goal.id}
                    onClick={() => navigate(`/goal/${goal.id}`)}
                    className="card text-left hover:border-accent/40 hover:bg-panel/80 transition-all group animate-slide-in flex items-start gap-4"
                  >
                    <div className={`w-8 h-8 rounded-lg ${sc.bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                      <Icon className={`w-4 h-4 ${sc.color} ${sc.spin ? 'animate-spin' : ''}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-bright text-sm font-medium truncate group-hover:text-accent transition-colors">{goal.command}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className={`badge ${sc.bg} ${sc.color}`}>{sc.label}</span>
                        <span className="text-muted text-xs flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDistanceToNow(new Date(goal.created_at), { addSuffix: true })}
                        </span>
                        {goal.task_count > 0 && (
                          <span className="text-muted text-xs">
                            {goal.completed_count}/{goal.task_count} tasks
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted group-hover:text-accent transition-colors flex-shrink-0 mt-1" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
