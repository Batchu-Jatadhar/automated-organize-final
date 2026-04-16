import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import {
  Cpu, Clock, Users, CheckCircle2, AlertTriangle,
  FileText, Loader2, Send, Star
} from 'lucide-react';

// Fetch publicly (no auth token needed)
const publicApi = axios.create({ baseURL: '/api', timeout: 30000 });

export default function PublicRegisterPage() {
  const { goalId } = useParams();

  const [formSchema, setFormSchema] = useState(null);   // registration_form from ops task
  const [eventInfo, setEventInfo] = useState(null);     // from marketing task
  const [regCount, setRegCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);    // success response
  const [submitError, setSubmitError] = useState('');

  // Load registration data securely from the public registry endpoint
  const load = useCallback(async () => {
    try {
      const { data } = await publicApi.get(`/register/${goalId}`);
      
      const tasks = data.tasks || [];

      // Find marketing task for event info
      const mktTask = tasks.find(t => t.department === 'marketing' && t.result);
      if (mktTask?.result) {
        try { setEventInfo(JSON.parse(mktTask.result)); } catch {}
      }

      // Find operations task with registration_form
      const opsTask = tasks.find(t => t.department === 'operations' && t.result);
      if (opsTask?.result) {
        try {
          const r = JSON.parse(opsTask.result);
          if (r.registration_form?.fields?.length) setFormSchema(r.registration_form);
        } catch {}
      }

      setRegCount(data.registrationCount || 0);
    } catch (err) {
      console.error('Failed to load registration details', err);
    }
    setLoading(false);
  }, [goalId]);

  useEffect(() => { load(); }, [load]);

  const validate = () => {
    const e = {};
    (formSchema?.fields || []).forEach(f => {
      if (f.required && !String(values[f.id] || '').trim()) e[f.id] = 'Required';
      if (f.type === 'email' && values[f.id] && !/^[^@]+@[^@]+\.[^@]+$/.test(values[f.id]))
        e[f.id] = 'Enter a valid email';
      if (f.type === 'url' && values[f.id] && !/^https?:\/\//.test(values[f.id]))
        e[f.id] = 'Must start with https://';
    });
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    setSubmitError('');
    try {
      const { data } = await publicApi.post(`/register/${goalId}`, values);
      setSubmitted(data);
      setRegCount(c => c + 1);
    } catch (err) {
      setSubmitError(err.response?.data?.error || 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const set = (id, val) => {
    setValues(v => ({ ...v, [id]: val }));
    setErrors(er => ({ ...er, [id]: '' }));
  };

  if (loading) return (
    <div className="min-h-screen bg-night flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
        <p className="text-muted text-sm">Loading registration…</p>
      </div>
    </div>
  );

  // ── Success state ────────────────────────────────────────────────────────────
  if (submitted) return (
    <div className="min-h-screen bg-night flex items-center justify-center p-4">
      <div className="fixed inset-0 opacity-[0.03]" style={{
        backgroundImage: 'linear-gradient(#6c63ff 1px, transparent 1px), linear-gradient(90deg, #6c63ff 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />
      <div className="relative z-10 max-w-md w-full text-center animate-fade-in">
        <div className="w-20 h-20 rounded-2xl bg-success/20 border border-success/40 flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="w-10 h-10 text-success" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">You're Registered! 🎉</h1>
        <p className="text-dim text-base mb-4">
          Thanks <span className="text-success font-semibold">{values.full_name || 'there'}</span>!<br />
          Your spot is confirmed.
        </p>
        <div className="bg-surface border border-border rounded-2xl p-6 text-left space-y-3 mb-6">
          <div className="flex justify-between">
            <span className="text-muted text-sm">Registration #</span>
            <span className="text-success font-display font-bold">#{submitted.registrationNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted text-sm">Name</span>
            <span className="text-bright text-sm">{values.full_name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted text-sm">Email</span>
            <span className="text-bright text-sm">{values.email}</span>
          </div>
          {values.team_name && (
            <div className="flex justify-between">
              <span className="text-muted text-sm">Team</span>
              <span className="text-bright text-sm">{values.team_name}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-muted text-sm">Submitted</span>
            <span className="text-muted text-sm">{new Date(submitted.submittedAt).toLocaleString()}</span>
          </div>
        </div>
        <p className="text-muted text-xs">A confirmation has been saved. See you at the event!</p>
        <button
          onClick={() => { setSubmitted(null); setValues({}); }}
          className="mt-4 text-xs text-muted hover:text-bright border border-border px-4 py-2 rounded-lg transition-all"
        >
          Register another person
        </button>
      </div>
    </div>
  );

  const eventTitle = eventInfo?.headline || formSchema?.title || 'Event Registration';
  const eventSubtitle = eventInfo?.subheadline || formSchema?.description || '';

  return (
    <div className="min-h-screen bg-night">
      <div className="fixed inset-0 opacity-[0.03]" style={{
        backgroundImage: 'linear-gradient(#6c63ff 1px, transparent 1px), linear-gradient(90deg, #6c63ff 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />

      {/* Header */}
      <header className="border-b border-border bg-void/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/40 flex items-center justify-center">
            <Cpu className="w-4 h-4 text-accent" />
          </div>
          <span className="font-display text-sm text-bright">AI<span className="text-accent">ORG</span></span>
          <span className="text-border mx-2">·</span>
          <span className="text-muted text-sm truncate">{formSchema?.title || 'Registration'}</span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10 relative z-10">

        {/* Event Hero */}
        <div className="rounded-2xl overflow-hidden border border-pink-400/25 bg-gradient-to-br from-pink-950/40 via-purple-950/40 to-indigo-950/40 mb-8 animate-fade-in">
          <div className="px-8 py-10">
            <p className="text-pink-400 text-xs font-display uppercase tracking-widest mb-3">📣 Event Registration</p>
            <h1 className="text-3xl font-bold text-white leading-tight mb-3">{eventTitle}</h1>
            {eventSubtitle && <p className="text-pink-300 text-lg mb-4">{eventSubtitle}</p>}
            {eventInfo?.body_copy && (
              <p className="text-slate-300 text-sm leading-relaxed max-w-2xl mb-5">{eventInfo.body_copy}</p>
            )}
            <div className="flex flex-wrap items-center gap-4 text-sm">
              {regCount > 0 && (
                <span className="flex items-center gap-1.5 text-pink-300">
                  <Users className="w-4 h-4" />
                  <strong>{regCount}</strong> registered so far
                </span>
              )}
              {formSchema?.deadline && (
                <span className="flex items-center gap-1.5 text-warning">
                  <Clock className="w-4 h-4" />
                  Deadline: {formSchema.deadline}
                </span>
              )}
              {formSchema?.max_participants && (
                <span className="flex items-center gap-1.5 text-blue-300">
                  <Users className="w-4 h-4" />
                  {formSchema.max_participants} spots total
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Key benefits */}
        {eventInfo?.key_benefits?.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            {eventInfo.key_benefits.slice(0, 4).map((b, i) => (
              <div key={i} className="bg-surface border border-border rounded-xl p-3 text-center">
                <Star className="w-4 h-4 text-pink-400 mx-auto mb-1.5" />
                <p className="text-dim text-xs leading-tight">{b}</p>
              </div>
            ))}
          </div>
        )}

        {/* Registration Form */}
        {!formSchema ? (
          <div className="card text-center py-16">
            <FileText className="w-10 h-10 text-border mx-auto mb-3" />
            <p className="text-muted text-sm">Registration form not available yet.</p>
            <p className="text-muted text-xs mt-1">The operations agent needs to complete first.</p>
          </div>
        ) : (
          <div className="card border-accent/20 animate-fade-in">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 rounded-xl bg-accent/20 border border-accent/40 flex items-center justify-center">
                <FileText className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h2 className="text-bright font-bold text-base">{formSchema.title}</h2>
                {formSchema.description && <p className="text-muted text-xs mt-0.5">{formSchema.description}</p>}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {formSchema.fields.map(field => (
                  <div
                    key={field.id}
                    className={
                      field.type === 'url' || field.id === 'dietary' || field.id === 'message'
                        ? 'sm:col-span-2'
                        : ''
                    }
                  >
                    <label className="block text-xs font-display text-muted uppercase tracking-wider mb-1.5">
                      {field.label}
                      {field.required && <span className="text-pink-400 ml-1">*</span>}
                    </label>

                    {field.type === 'select' ? (
                      <select
                        value={values[field.id] || ''}
                        onChange={e => set(field.id, e.target.value)}
                        className="w-full bg-surface border border-border rounded-xl px-3 py-2.5 text-sm text-bright focus:outline-none focus:border-accent transition-colors appearance-none cursor-pointer"
                      >
                        <option value="">Select…</option>
                        {(field.options || []).map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : field.type === 'textarea' ? (
                      <textarea
                        value={values[field.id] || ''}
                        placeholder={field.placeholder || ''}
                        onChange={e => set(field.id, e.target.value)}
                        rows={3}
                        className="w-full bg-surface border border-border rounded-xl px-3 py-2.5 text-sm text-bright placeholder-muted focus:outline-none focus:border-accent transition-colors resize-none"
                      />
                    ) : (
                      <input
                        type={field.type || 'text'}
                        value={values[field.id] || ''}
                        placeholder={field.placeholder || ''}
                        onChange={e => set(field.id, e.target.value)}
                        className="w-full bg-surface border border-border rounded-xl px-3 py-2.5 text-sm text-bright placeholder-muted focus:outline-none focus:border-accent transition-colors"
                      />
                    )}

                    {errors[field.id] && (
                      <p className="text-pink-400 text-xs mt-1 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> {errors[field.id]}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {submitError && (
                <div className="bg-danger/10 border border-danger/30 rounded-xl px-4 py-3 text-danger text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {submitError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-400 hover:to-purple-400 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl transition-all text-sm font-display tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-pink-500/20"
              >
                {submitting ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Submitting…</>
                ) : (
                  <><Send className="w-4 h-4" /> Register Now</>
                )}
              </button>
              <p className="text-muted text-xs text-center">
                Fields marked <span className="text-pink-400">*</span> are required ·{' '}
                {regCount > 0 && <span>{regCount} people registered</span>}
              </p>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
