import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { Cpu, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const { login, register, verifyMfa } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login', 'register', or 'mfa'
  const [form, setForm] = useState({ email: '', password: '', name: '', otp: '' });
  const [mfaUserId, setMfaUserId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'mfa') {
        await verifyMfa(mfaUserId, form.otp);
        navigate('/');
      } else if (mode === 'login') {
        const result = await login(form.email, form.password);
        if (result && result.mfaRequired) {
          setMfaUserId(result.userId);
          setMode('mfa');
        } else {
          navigate('/');
        }
      } else {
        await register(form.email, form.password, form.name);
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-night flex items-center justify-center p-4">
      {/* Background grid */}
      <div className="fixed inset-0 opacity-5" style={{
        backgroundImage: 'linear-gradient(#6c63ff 1px, transparent 1px), linear-gradient(90deg, #6c63ff 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />

      <div className="w-full max-w-sm relative z-10 animate-fade-in">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-14 h-14 rounded-2xl bg-accent/20 border border-accent/40 flex items-center justify-center mb-4">
            <Cpu className="w-7 h-7 text-accent" />
          </div>
          <h1 className="font-display text-xl text-bright">AI<span className="text-accent">ORG</span></h1>
          <p className="text-muted text-xs mt-1">Autonomous Organization Platform</p>
        </div>

        {/* Card */}
        <div className="card">
          {mode !== 'mfa' && (
            <div className="flex gap-1 mb-6 bg-surface rounded-lg p-1">
              {['login', 'register'].map((m) => (
                <button
                  key={m}
                  onClick={() => { setMode(m); setError(''); setForm(f => ({...f, password: ''})); }}
                  className={`flex-1 py-2 text-xs font-display rounded-md transition-all capitalize ${
                    mode === m ? 'bg-accent text-white' : 'text-muted hover:text-dim'
                  }`}
                >
                  {m === 'login' ? 'Sign In' : 'Register'}
                </button>
              ))}
            </div>
          )}

          {mode === 'mfa' && (
            <div className="text-center mb-6">
              <h2 className="text-bright font-bold mb-1">Two-Factor Authentication</h2>
              <p className="text-muted text-xs">Enter the 6-digit OTP sent to your email.</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === 'mfa' ? (
              <input
                type="text"
                placeholder="6-digit OTP"
                value={form.otp}
                onChange={(e) => setForm(f => ({ ...f, otp: e.target.value }))}
                className="input-field text-center tracking-widest text-lg font-mono"
                maxLength={6}
                required
              />
            ) : (
              <>
                {mode === 'register' && (
                  <input
                    type="text"
                    placeholder="Full name"
                    value={form.name}
                    onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
                    className="input-field"
                    required
                  />
                )}
                <input
                  type="email"
                  placeholder="Email address"
                  value={form.email}
                  onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))}
                  className="input-field"
                  required
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={form.password}
                  onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))}
                  className="input-field"
                  required
                />
              </>
            )}

            {error && (
               <div className="flex items-center gap-2 text-danger text-xs bg-danger/10 border border-danger/20 rounded-lg px-3 py-2">
                 <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                 {error}
               </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary mt-1 flex items-center justify-center gap-2">
              {loading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Processing...</>
              ) : mode === 'mfa' ? 'Verify OTP' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
            
            {mode === 'mfa' && (
              <button
                type="button"
                onClick={() => setMode('login')}
                className="text-muted hover:text-bright text-xs mt-2 transition-colors"
              >
                Back to Login
              </button>
            )}
          </form>

          {mode !== 'mfa' && (
            <p className="text-center text-muted text-xs mt-4">
              Demo: <span className="text-dim font-display">admin@aiorg.com</span> / <span className="text-dim font-display">password</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
