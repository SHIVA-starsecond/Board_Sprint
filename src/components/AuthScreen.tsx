import { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, GraduationCap, KeyRound, Mail, Sparkles, User } from 'lucide-react';
import { friendlyAuthError, getSupabase, IS_SUPABASE_CONFIGURED } from '../lib/supabase';

export type AuthMode = 'login' | 'register' | 'forgot';

interface AuthScreenProps {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onAuthenticated: (isNewSignup: boolean) => Promise<void>;
}

export function AuthScreen({ mode, onModeChange, onAuthenticated }: AuthScreenProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!IS_SUPABASE_CONFIGURED) {
      setError('Supabase keys are missing. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel → Settings → Environment Variables.');
      return;
    }

    const sb = getSupabase();
    setLoading(true);
    try {
      if (mode === 'forgot') {
        const { error: resetErr } = await sb.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/login`,
        });
        if (resetErr) throw new Error(friendlyAuthError(resetErr.message));
        setNotice('Password reset link sent! Check your email inbox.');
        return;
      }

      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }

      if (mode === 'register') {
        if (!name.trim()) {
          setError('Please enter your name.');
          return;
        }
        const { data, error: signUpErr } = await sb.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { name: name.trim() } },
        });
        if (signUpErr) throw new Error(friendlyAuthError(signUpErr.message));
        if (!data.session) {
          setNotice('Account created! Please confirm your email link, then log in.');
          onModeChange('login');
          return;
        }
        await onAuthenticated(true);
      } else {
        const { error: signInErr } = await sb.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInErr) throw new Error(friendlyAuthError(signInErr.message));
        await onAuthenticated(false);
      }
    } catch (err) {
      setError(friendlyAuthError((err as Error).message));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    if (!IS_SUPABASE_CONFIGURED) {
      setError('Supabase keys are missing. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY first.');
      return;
    }
    setGoogleLoading(true);
    try {
      const { error: oErr } = await getSupabase().auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/` },
      });
      if (oErr) throw new Error(friendlyAuthError(oErr.message));
    } catch (err) {
      setError(friendlyAuthError((err as Error).message));
      setGoogleLoading(false);
    }
  };

  return (
    <div
      className="min-h-dvh flex items-center justify-center p-4 md:p-8"
      style={{ background: 'var(--bg)', backgroundImage: 'var(--bg-glow)' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md space-y-5"
      >
        {/* Brand Header */}
        <div className="text-center space-y-2.5">
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center shadow-lg"
            style={{ background: 'linear-gradient(135deg, var(--primary), var(--sky))' }}
          >
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">BoardSprint CBSE</h1>
            <p className="text-xs md:text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Your personal Class 10 & 12 board PYQ arena ✨
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <div className="surface-card p-5 md:p-6 space-y-4">
          {mode !== 'forgot' ? (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl surface-soft">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  onModeChange('login');
                }}
                className="py-2 rounded-lg text-xs font-bold transition"
                style={{
                  background: mode === 'login' ? 'var(--surface)' : 'transparent',
                  color: mode === 'login' ? 'var(--primary)' : 'var(--text-muted)',
                }}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  onModeChange('register');
                }}
                className="py-2 rounded-lg text-xs font-bold transition"
                style={{
                  background: mode === 'register' ? 'var(--surface)' : 'transparent',
                  color: mode === 'register' ? 'var(--primary)' : 'var(--text-muted)',
                }}
              >
                Create Account
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="font-display font-bold text-base flex items-center gap-2">
                <KeyRound className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                Reset Password
              </div>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setNotice(null);
                  onModeChange('login');
                }}
                className="text-xs font-bold"
                style={{ color: 'var(--primary)' }}
              >
                Back to Login
              </button>
            </div>
          )}

          {!IS_SUPABASE_CONFIGURED && (
            <div
              className="rounded-xl p-3 text-xs border leading-relaxed"
              style={{
                background: 'rgba(245,158,11,0.12)',
                borderColor: 'rgba(245,158,11,0.35)',
                color: 'var(--amber)',
              }}
            >
              <strong>Setup needed:</strong> Connect your Supabase project by adding <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in Vercel Environment Variables and running <code>supabase/schema.sql</code>.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <div className="space-y-1">
                <label className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                  Your Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    autoComplete="name"
                    className="w-full rounded-xl pl-9 pr-3 py-2.5 text-sm surface-soft border outline-none"
                    style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full rounded-xl pl-9 pr-3 py-2.5 text-sm surface-soft border outline-none"
                  style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setNotice(null);
                        onModeChange('forgot');
                      }}
                      className="text-[11px] font-semibold"
                      style={{ color: 'var(--primary)' }}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter password'}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    className="w-full rounded-xl px-3 pr-10 py-2.5 text-sm surface-soft border outline-none"
                    style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 opacity-60 hover:opacity-100"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div
                className="rounded-xl px-3 py-2 text-xs font-semibold border"
                style={{ background: 'rgba(244,63,94,0.12)', borderColor: 'rgba(244,63,94,0.3)', color: 'var(--rose)' }}
              >
                {error}
              </div>
            )}

            {notice && (
              <div
                className="rounded-xl px-3 py-2 text-xs font-semibold border"
                style={{ background: 'rgba(34,197,94,0.12)', borderColor: 'rgba(34,197,94,0.3)', color: 'var(--mint)' }}
              >
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl btn-arcade text-sm font-bold flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              {loading
                ? 'Please wait...'
                : mode === 'register'
                ? 'Create My Account'
                : mode === 'forgot'
                ? 'Send Reset Link'
                : 'Log In to Study'}
            </button>
          </form>

          {mode !== 'forgot' && (
            <>
              <div className="flex items-center gap-3 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                <div className="h-px flex-1" style={{ background: 'var(--border)' }} />
                <span>OR</span>
                <div className="h-px flex-1" style={{ background: 'var(--border)' }} />
              </div>

              <button
                type="button"
                disabled={googleLoading}
                onClick={handleGoogle}
                className="w-full py-2.5 rounded-xl surface-soft border text-xs font-bold flex items-center justify-center gap-2.5 active:scale-[0.98] transition"
                style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                {googleLoading ? 'Connecting Google...' : 'Continue with Google'}
              </button>
            </>
          )}
        </div>

        <p className="text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Private progress per student · Class 10 & 12 isolated ·{' '}
          <a href="/privacy" className="underline hover:opacity-80" style={{ color: 'var(--primary)' }}>
            Privacy Policy
          </a>
        </p>
      </motion.div>
    </div>
  );
}
