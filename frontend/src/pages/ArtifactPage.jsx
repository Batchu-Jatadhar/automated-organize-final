import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api.js';
import {
  ArrowLeft, Megaphone, Settings, DollarSign, BarChart2,
  Twitter, Linkedin, Instagram, Mail, Hash, Target, Clock,
  CheckSquare, AlertTriangle, TrendingUp, Users, Calendar,
  ExternalLink, Loader2, Bot, FileText, CheckCircle2
} from 'lucide-react';

// ─── Registration Form Component ──────────────────────────────────────────────
function RegistrationForm({ form }) {
  const [values, setValues] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    (form.fields || []).forEach(f => {
      if (f.required && !values[f.id]?.trim?.()) e[f.id] = 'This field is required';
      if (f.type === 'email' && values[f.id] && !/^[^@]+@[^@]+\.[^@]+$/.test(values[f.id]))
        e[f.id] = 'Enter a valid email';
      if (f.type === 'url' && values[f.id] && !/^https?:\/\//.test(values[f.id]))
        e[f.id] = 'Must start with http:// or https://';
    });
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setSubmitted(true);
  };

  if (submitted) return (
    <div className="card border-success/30 bg-success/5 text-center py-12 animate-fade-in">
      <div className="w-16 h-16 rounded-full bg-success/20 border border-success/40 flex items-center justify-center mx-auto mb-4">
        <CheckCircle2 className="w-8 h-8 text-success" />
      </div>
      <h3 className="text-bright text-xl font-bold mb-2">Registration Submitted!</h3>
      <p className="text-dim text-sm">Thanks <span className="text-success font-medium">{values.full_name || 'there'}</span> — you're registered for <span className="text-success">{form.title}</span>.</p>
      <p className="text-muted text-xs mt-2">A confirmation will be sent to {values.email || 'your email'}.</p>
      <button onClick={() => { setSubmitted(false); setValues({}); }} className="mt-6 text-xs text-muted hover:text-bright border border-border px-4 py-2 rounded-lg transition-all">
        Submit another response
      </button>
    </div>
  );

  return (
    <div className="card border-blue-400/20">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-lg bg-blue-400/20 flex items-center justify-center">
            <FileText className="w-4 h-4 text-blue-400" />
          </div>
          <h3 className="text-bright text-lg font-bold">{form.title}</h3>
        </div>
        {form.description && <p className="text-dim text-sm leading-relaxed ml-11">{form.description}</p>}
        <div className="flex flex-wrap gap-4 mt-3 ml-11">
          {form.deadline && (
            <span className="text-xs text-warning flex items-center gap-1">
              <Clock className="w-3 h-3" /> Deadline: {form.deadline}
            </span>
          )}
          {form.max_participants && (
            <span className="text-xs text-blue-400 flex items-center gap-1">
              <Users className="w-3 h-3" /> Max {form.max_participants} participants
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(form.fields || []).map(field => (
            <div key={field.id} className={field.type === 'url' || field.id === 'dietary' ? 'sm:col-span-2' : ''}>
              <label className="block text-xs font-display text-muted uppercase tracking-wider mb-1.5">
                {field.label}
                {field.required && <span className="text-danger ml-1">*</span>}
              </label>

              {field.type === 'select' ? (
                <select
                  value={values[field.id] || ''}
                  onChange={e => { setValues(v => ({ ...v, [field.id]: e.target.value })); setErrors(er => ({ ...er, [field.id]: '' })); }}
                  className="w-full bg-surface border border-border rounded-xl px-3 py-2.5 text-sm text-bright focus:outline-none focus:border-accent transition-colors appearance-none"
                >
                  <option value="">Select…</option>
                  {(field.options || []).map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              ) : (
                <input
                  type={field.type || 'text'}
                  value={values[field.id] || ''}
                  placeholder={field.placeholder || ''}
                  onChange={e => { setValues(v => ({ ...v, [field.id]: e.target.value })); setErrors(er => ({ ...er, [field.id]: '' })); }}
                  className="w-full bg-surface border border-border rounded-xl px-3 py-2.5 text-sm text-bright placeholder-muted focus:outline-none focus:border-accent transition-colors"
                />
              )}

              {errors[field.id] && (
                <p className="text-danger text-xs mt-1 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {errors[field.id]}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="w-full bg-accent hover:bg-accent/80 text-white font-bold py-3 rounded-xl transition-all text-sm font-display tracking-wide"
          >
            Submit Registration →
          </button>
          <p className="text-muted text-xs text-center mt-2">Fields marked with <span className="text-danger">*</span> are required</p>
        </div>
      </form>
    </div>
  );
}

// ─── Marketing Artifact ───────────────────────────────────────────────────────
function MarketingArtifact({ data, taskTitle, goalId }) {
  const [activePost, setActivePost] = useState(0);
  const navigate = useNavigate();
  const platformIcons = { 'Twitter/X': Twitter, LinkedIn: Linkedin, Instagram: Instagram };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Promo Hero Card */}
      <div className="rounded-2xl overflow-hidden border border-pink-400/30 bg-gradient-to-br from-pink-950/40 via-purple-950/40 to-indigo-950/40">
        <div className="px-8 py-10">
          <p className="text-pink-400 text-xs font-display uppercase tracking-widest mb-3">📣 Event Promotion</p>
          {data.headline && (
            <h2 className="text-3xl font-bold text-white leading-tight mb-3">{data.headline}</h2>
          )}
          {data.subheadline && (
            <p className="text-pink-300 text-lg mb-6">{data.subheadline}</p>
          )}
          {data.body_copy && (
            <p className="text-slate-300 text-base leading-relaxed max-w-2xl mb-6">{data.body_copy}</p>
          )}
          <div className="flex flex-wrap gap-2 mb-6">
            {data.hashtags?.map(tag => (
              <span key={tag} className="bg-pink-400/20 text-pink-300 text-sm px-3 py-1 rounded-full border border-pink-400/30">
                {tag}
              </span>
            ))}
          </div>
          {data.cta_text && (
            <button
              onClick={() => navigate(`/register/${goalId}`)}
              className="inline-flex items-center gap-2 bg-pink-500 hover:bg-pink-400 text-white font-bold px-6 py-3 rounded-xl cursor-pointer transition-all shadow-lg shadow-pink-500/30"
            >
              {data.cta_text} &rarr;
            </button>
          )}
        </div>
      </div>

      {/* Key Benefits */}
      {data.key_benefits?.length > 0 && (
        <div className="card">
          <p className="text-pink-400 text-xs font-display uppercase tracking-widest mb-4">✨ Key Benefits</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.key_benefits.map((b, i) => (
              <div key={i} className="flex items-start gap-3 bg-surface rounded-xl p-3">
                <span className="text-pink-400 text-lg">{'★'}</span>
                <p className="text-dim text-sm leading-relaxed">{b}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Social Media Posts */}
      {data.social_posts?.length > 0 && (
        <div className="card">
          <p className="text-pink-400 text-xs font-display uppercase tracking-widest mb-4">📱 Social Media Posts</p>
          <div className="flex gap-2 mb-4">
            {data.social_posts.map((post, i) => {
              const Icon = platformIcons[post.platform] || Hash;
              return (
                <button
                  key={i}
                  onClick={() => setActivePost(i)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-display transition-all ${
                    activePost === i ? 'bg-pink-500 text-white' : 'bg-surface text-muted hover:text-bright'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {post.platform}
                </button>
              );
            })}
          </div>
          {data.social_posts[activePost] && (
            <div className="bg-surface rounded-xl p-4 border border-border">
              {(() => {
                const Icon = platformIcons[data.social_posts[activePost].platform] || Hash;
                return (
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-pink-400/20 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-4 h-4 text-pink-400" />
                    </div>
                    <p className="text-dim text-sm leading-relaxed whitespace-pre-wrap">
                      {data.social_posts[activePost].content}
                    </p>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* Email Preview */}
      {(data.email_subject || data.email_preview) && (
        <div className="card border-pink-400/20">
          <p className="text-pink-400 text-xs font-display uppercase tracking-widest mb-4">
            <Mail className="inline w-3 h-3 mr-1" /> Email Campaign
          </p>
          {data.email_subject && (
            <div className="bg-surface rounded-xl p-4 mb-3">
              <p className="text-muted text-xs mb-1">Subject Line</p>
              <p className="text-bright text-sm font-medium">{data.email_subject}</p>
            </div>
          )}
          {data.email_preview && (
            <div className="bg-surface rounded-xl p-4">
              <p className="text-muted text-xs mb-1">Preview Text</p>
              <p className="text-dim text-sm">{data.email_preview}</p>
            </div>
          )}
        </div>
      )}

      {/* Target Audience */}
      {data.target_audience && (
        <div className="card">
          <p className="text-pink-400 text-xs font-display uppercase tracking-widest mb-2">
            <Users className="inline w-3 h-3 mr-1" /> Target Audience
          </p>
          <p className="text-dim text-sm leading-relaxed">{data.target_audience}</p>
        </div>
      )}
    </div>
  );
}

// ─── Operations Artifact ──────────────────────────────────────────────────────
function OperationsArtifact({ data }) {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Registration Form — shown first so it's immediately visible */}
      {data.registration_form?.fields?.length > 0 && (
        <RegistrationForm form={data.registration_form} />
      )}
      {/* Venue */}
      {(data.venue_name || data.venue_requirements?.length > 0) && (
        <div className="card border-blue-400/20 bg-blue-400/5">
          <p className="text-blue-400 text-xs font-display uppercase tracking-widest mb-4">🏢 Venue & Facilities</p>
          {data.venue_name && <p className="text-bright text-lg font-semibold mb-3">{data.venue_name}</p>}
          {data.venue_requirements?.length > 0 && (
            <ul className="space-y-2">
              {data.venue_requirements.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-dim text-sm">
                  <span className="text-blue-400 mt-0.5">▸</span> {r}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Schedule Timeline */}
      {data.schedule?.length > 0 && (
        <div className="card">
          <p className="text-blue-400 text-xs font-display uppercase tracking-widest mb-6">
            <Calendar className="inline w-3 h-3 mr-1" /> Event Schedule
          </p>
          <div className="relative">
            <div className="absolute left-[5.5rem] top-0 bottom-0 w-px bg-border" />
            <div className="space-y-0">
              {data.schedule.map((slot, i) => (
                <div key={i} className="flex gap-4 group">
                  <div className="w-20 text-right flex-shrink-0 py-3">
                    <span className="text-blue-400 text-xs font-display font-bold">
                      {slot.time || slot.phase || `Step ${i + 1}`}
                    </span>
                  </div>
                  <div className="relative flex-shrink-0 py-3">
                    <div className="w-3 h-3 rounded-full bg-blue-400 border-2 border-void group-hover:scale-125 transition-transform" />
                  </div>
                  <div className="flex-1 py-3 pb-5">
                    <p className="text-bright text-sm font-medium">
                      {slot.activity || slot.task || Object.values(slot)[1] || '—'}
                    </p>
                    {slot.responsible && (
                      <p className="text-muted text-xs mt-0.5">
                        <span className="text-blue-400">Owner:</span> {slot.responsible}
                      </p>
                    )}
                    {slot.notes && (
                      <p className="text-muted text-xs mt-0.5">{slot.notes}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Setup Checklist */}
      {data.setup_checklist?.length > 0 && (
        <div className="card">
          <p className="text-blue-400 text-xs font-display uppercase tracking-widest mb-4">
            <CheckSquare className="inline w-3 h-3 mr-1" /> Setup Checklist
          </p>
          <div className="space-y-2">
            {data.setup_checklist.map((item, i) => (
              <div key={i} className="flex items-start gap-3 bg-surface rounded-xl p-3">
                <div className="w-4 h-4 rounded border border-blue-400/50 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-bright text-sm">{item.item || item}</p>
                  {item.deadline && <p className="text-muted text-xs mt-0.5">Due: {item.deadline}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resources */}
      {data.resources_needed?.length > 0 && (
        <div className="card">
          <p className="text-blue-400 text-xs font-display uppercase tracking-widest mb-4">🛠 Resources Needed</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.resources_needed.map((r, i) => (
              <div key={i} className="bg-surface rounded-xl p-3 border border-border">
                <p className="text-bright text-sm font-medium">{r.item || r}</p>
                {r.quantity && <p className="text-muted text-xs mt-1">Qty: {r.quantity}</p>}
                {r.estimated_cost && <p className="text-success text-xs">{r.estimated_cost}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Risk Factors */}
      {data.risk_factors?.length > 0 && (
        <div className="card border-warning/20 bg-warning/5">
          <p className="text-warning text-xs font-display uppercase tracking-widest mb-3">
            <AlertTriangle className="inline w-3 h-3 mr-1" /> Risk Factors
          </p>
          <ul className="space-y-2">
            {data.risk_factors.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-dim text-sm">
                <span className="text-warning mt-0.5">⚠</span> {r}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── Finance Artifact ──────────────────────────────────────────────────────────
function FinanceArtifact({ data }) {
  const categories = data.budget_breakdown ? Object.entries(data.budget_breakdown) : [];
  const totalStr = data.total_estimated_cost || '$0';

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Budget Table */}
      {categories.length > 0 && (
        <div className="card">
          <p className="text-success text-xs font-display uppercase tracking-widest mb-4">
            <DollarSign className="inline w-3 h-3 mr-1" /> Budget Breakdown
          </p>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full">
              <thead>
                <tr className="bg-surface border-b border-border">
                  <th className="text-left text-xs text-muted font-display uppercase tracking-wider px-4 py-3">Category</th>
                  <th className="text-right text-xs text-muted font-display uppercase tracking-wider px-4 py-3">Amount</th>
                  <th className="text-left text-xs text-muted font-display uppercase tracking-wider px-4 py-3 hidden sm:table-cell">Notes</th>
                </tr>
              </thead>
              <tbody>
                {categories.map(([category, value], i) => {
                  const amount = typeof value === 'object' ? value.amount : value;
                  const notes = typeof value === 'object' ? value.notes : '';
                  return (
                    <tr key={i} className="border-b border-border last:border-0 hover:bg-surface/50 transition-colors">
                      <td className="px-4 py-3 text-bright text-sm">{category}</td>
                      <td className="px-4 py-3 text-success text-sm font-bold text-right font-display">{amount}</td>
                      <td className="px-4 py-3 text-muted text-xs hidden sm:table-cell">{notes}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-success/10 border-t-2 border-success/30">
                  <td className="px-4 py-4 text-bright font-display font-bold uppercase tracking-wide">Total Estimated Cost</td>
                  <td className="px-4 py-4 text-success text-lg font-display font-bold text-right">{totalStr}</td>
                  <td className="hidden sm:table-cell"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Revenue Sources */}
      {data.revenue_sources?.length > 0 && (
        <div className="card border-success/20">
          <p className="text-success text-xs font-display uppercase tracking-widest mb-4">
            <TrendingUp className="inline w-3 h-3 mr-1" /> Revenue Sources
          </p>
          <div className="space-y-3">
            {data.revenue_sources.map((src, i) => (
              <div key={i} className="flex items-center justify-between bg-surface rounded-xl px-4 py-3">
                <div>
                  <p className="text-bright text-sm font-medium">{src.source || src}</p>
                  {src.probability && (
                    <span className={`text-xs ${src.probability === 'High' ? 'text-success' : src.probability === 'Medium' ? 'text-warning' : 'text-muted'}`}>
                      {src.probability} probability
                    </span>
                  )}
                </div>
                {src.amount && <span className="text-success text-sm font-bold font-display">{src.amount}</span>}
              </div>
            ))}
            {data.net_cost && (
              <div className="flex items-center justify-between bg-surface rounded-xl px-4 py-3 border border-success/30">
                <p className="text-bright font-bold">Net Cost (after revenue)</p>
                <span className="text-success font-bold font-display text-lg">{data.net_cost}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Payment Timeline */}
      {data.payment_timeline?.length > 0 && (
        <div className="card">
          <p className="text-success text-xs font-display uppercase tracking-widest mb-4">
            <Clock className="inline w-3 h-3 mr-1" /> Payment Timeline
          </p>
          <div className="space-y-3">
            {data.payment_timeline.map((p, i) => (
              <div key={i} className="flex items-start gap-4 bg-surface rounded-xl p-3">
                <div className="w-2 h-2 rounded-full bg-success mt-2 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-bright text-sm font-medium">{p.milestone || p}</p>
                  {p.notes && <p className="text-muted text-xs mt-0.5">{p.notes}</p>}
                </div>
                {p.amount && <span className="text-success text-sm font-bold font-display flex-shrink-0">{p.amount}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cost Saving Tips */}
      {data.cost_saving_tips?.length > 0 && (
        <div className="card border-warning/20 bg-warning/5">
          <p className="text-warning text-xs font-display uppercase tracking-widest mb-3">💡 Cost Saving Tips</p>
          <ul className="space-y-2">
            {data.cost_saving_tips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-dim text-sm">
                <span className="text-warning">▸</span> {tip}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── Analytics Artifact ────────────────────────────────────────────────────────
function AnalyticsArtifact({ data }) {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Success Definition */}
      {data.success_definition && (
        <div className="card border-indigo-400/30 bg-indigo-400/5">
          <p className="text-indigo-400 text-xs font-display uppercase tracking-widest mb-2">🎯 Definition of Success</p>
          <p className="text-bright text-base leading-relaxed">{data.success_definition}</p>
        </div>
      )}

      {/* KPI Cards */}
      {data.kpis?.length > 0 && (
        <div className="card">
          <p className="text-indigo-400 text-xs font-display uppercase tracking-widest mb-4">
            <Target className="inline w-3 h-3 mr-1" /> Key Performance Indicators
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.kpis.map((kpi, i) => (
              <div key={i} className="bg-surface border border-border rounded-xl p-4 hover:border-indigo-400/40 transition-all">
                <p className="text-bright text-sm font-bold mb-2">{kpi.name || kpi}</p>
                {kpi.target && (
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className="text-indigo-400 text-2xl font-display font-bold">{kpi.target}</span>
                    {kpi.unit && <span className="text-muted text-xs">{kpi.unit}</span>}
                  </div>
                )}
                {kpi.tracking_method && (
                  <p className="text-muted text-xs"><span className="text-indigo-400">Track:</span> {kpi.tracking_method}</p>
                )}
                {kpi.frequency && (
                  <p className="text-muted text-xs"><span className="text-indigo-400">Frequency:</span> {kpi.frequency}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pre / During / Post metrics */}
      {(data.pre_event_metrics?.length || data.during_event_metrics?.length || data.post_event_metrics?.length) ? (
        <div className="card">
          <p className="text-indigo-400 text-xs font-display uppercase tracking-widest mb-4">📅 Metrics by Phase</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Pre-Event', items: data.pre_event_metrics, color: 'text-blue-400' },
              { label: 'During Event', items: data.during_event_metrics, color: 'text-indigo-400' },
              { label: 'Post-Event', items: data.post_event_metrics, color: 'text-purple-400' },
            ].map(phase => (
              phase.items?.length > 0 && (
                <div key={phase.label} className="bg-surface rounded-xl p-4">
                  <p className={`text-xs font-display font-bold uppercase tracking-wider mb-3 ${phase.color}`}>{phase.label}</p>
                  <ul className="space-y-2">
                    {phase.items.map((m, i) => (
                      <li key={i} className="text-dim text-xs flex items-start gap-1.5">
                        <span className={`${phase.color} mt-0.5 flex-shrink-0`}>▸</span> {m}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            ))}
          </div>
        </div>
      ) : null}

      {/* Measurement Plan */}
      {data.measurement_plan && (
        <div className="card">
          <p className="text-indigo-400 text-xs font-display uppercase tracking-widest mb-2">📐 Measurement Plan</p>
          <p className="text-dim text-sm leading-relaxed">{data.measurement_plan}</p>
        </div>
      )}

      {/* Reporting Schedule */}
      {data.reporting_schedule?.length > 0 && (
        <div className="card">
          <p className="text-indigo-400 text-xs font-display uppercase tracking-widest mb-4">📊 Reporting Schedule</p>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full">
              <thead>
                <tr className="bg-surface border-b border-border">
                  <th className="text-left text-xs text-muted px-4 py-3">Report</th>
                  <th className="text-left text-xs text-muted px-4 py-3">Frequency</th>
                  <th className="text-left text-xs text-muted px-4 py-3">Audience</th>
                </tr>
              </thead>
              <tbody>
                {data.reporting_schedule.map((r, i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 text-bright text-sm">{r.report || r}</td>
                    <td className="px-4 py-3 text-indigo-400 text-sm">{r.frequency}</td>
                    <td className="px-4 py-3 text-muted text-sm">{r.audience}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tools */}
      {data.tracking_tools?.length > 0 && (
        <div className="card">
          <p className="text-indigo-400 text-xs font-display uppercase tracking-widest mb-3">🛠 Tracking Tools</p>
          <div className="flex flex-wrap gap-2">
            {data.tracking_tools.map((tool, i) => (
              <span key={i} className="bg-indigo-400/10 text-indigo-300 border border-indigo-400/30 text-sm px-3 py-1.5 rounded-xl">
                {tool}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Artifact Page ────────────────────────────────────────────────────────
export default function ArtifactPage() {
  const { goalId, taskId } = useParams();
  const navigate = useNavigate();
  const [goal, setGoal] = useState(null);
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const { data } = await api.get(`/goals/${goalId}`);
      setGoal(data);
      const found = (data.tasks || []).find(t => t.id === taskId);
      setTask(found || null);
    } catch {}
    setLoading(false);
  }, [goalId, taskId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) return (
    <div className="min-h-screen bg-night flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-accent animate-spin" />
    </div>
  );

  if (!task) return (
    <div className="min-h-screen bg-night flex items-center justify-center">
      <p className="text-muted">Task not found</p>
    </div>
  );

  let result = null;
  try { result = task.result ? JSON.parse(task.result) : null; } catch {}

  const DEPT_META = {
    marketing: { label: 'Marketing', color: 'text-pink-400', bg: 'bg-pink-400/10', border: 'border-pink-400/30', Icon: Megaphone },
    operations: { label: 'Operations', color: 'text-blue-400', bg: 'bg-blue-400/10', border: 'border-blue-400/30', Icon: Settings },
    finance: { label: 'Finance', color: 'text-success', bg: 'bg-success/10', border: 'border-success/30', Icon: DollarSign },
    analytics: { label: 'Analytics', color: 'text-indigo-400', bg: 'bg-indigo-400/10', border: 'border-indigo-400/30', Icon: BarChart2 },
  };
  const meta = DEPT_META[task.department] || DEPT_META.operations;
  const { Icon } = meta;

  return (
    <div className="min-h-screen bg-night">
      <div className="fixed inset-0 opacity-[0.03]" style={{
        backgroundImage: 'linear-gradient(#6c63ff 1px, transparent 1px), linear-gradient(90deg, #6c63ff 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />

      {/* Header */}
      <header className="border-b border-border bg-void/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate(`/goal/${goalId}`)} className="text-muted hover:text-bright transition-colors">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className={`w-8 h-8 rounded-lg ${meta.bg} border ${meta.border} flex items-center justify-center`}>
            <Icon className={`w-4 h-4 ${meta.color}`} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-bright text-sm font-medium truncate">{task.title}</p>
            <p className="text-muted text-xs">{meta.label} Department — AI Generated Artifact</p>
          </div>
          <span className="badge bg-success/10 text-success">
            <span className="status-dot bg-success" /> Done
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 relative z-10">
        {/* Agent badge */}
        <div className="flex items-center gap-3 mb-6 p-4 bg-accent/5 border border-accent/20 rounded-xl animate-fade-in">
          <div className="w-9 h-9 rounded-xl bg-accent/20 border border-accent/40 flex items-center justify-center flex-shrink-0">
            <Bot className="w-5 h-5 text-accent" />
          </div>
          <div>
            <p className="text-accent text-xs font-display uppercase tracking-wider">{task.agent_type?.replace(/_/g, ' ')} — Completed</p>
            <p className="text-dim text-sm mt-0.5">{result?.result || task.description}</p>
          </div>
        </div>

        {/* No result yet */}
        {!result && (
          <div className="card text-center py-16">
            <Loader2 className="w-8 h-8 text-accent animate-spin mx-auto mb-3" />
            <p className="text-muted text-sm">Agent is still generating the artifact…</p>
          </div>
        )}

        {/* Render department-specific artifact */}
        {result && task.department === 'marketing' && <MarketingArtifact data={result} taskTitle={task.title} goalId={goalId} />}
        {result && task.department === 'operations' && <OperationsArtifact data={result} />}
        {result && task.department === 'finance' && <FinanceArtifact data={result} />}
        {result && task.department === 'analytics' && <AnalyticsArtifact data={result} />}

        {/* Insights footer */}
        {result?.insights && (
          <div className="mt-8 p-4 bg-accent/5 border border-accent/20 rounded-xl">
            <p className="text-accent text-xs font-display uppercase tracking-wider mb-1">💡 Agent Insight</p>
            <p className="text-dim text-sm italic leading-relaxed">{result.insights}</p>
          </div>
        )}
      </main>
    </div>
  );
}
