import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { Button, ErrorBanner, Field, Input } from '../components/ui';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function requestReset(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const data = await api<{ message: string; token?: string | null }>('/auth/forgot-password', {
        method: 'POST',
        body: { email: email.trim() },
      });
      setMessage(data.message);
      // Without an email provider configured the server returns the reset token
      // directly so the flow stays usable instead of silently failing.
      if (data.token) setToken(data.token);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword(event: React.FormEvent) {
    event.preventDefault();
    if (!token) return;
    setError(null);
    setLoading(true);
    try {
      await api('/auth/reset-password', { method: 'POST', body: { token, password } });
      setMessage('Your password has been updated. You can log in now.');
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-nova-50 px-4 py-10 dark:from-[#070a19] dark:via-[#0b1024] dark:to-[#141b3f]">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-white/[0.05]">
        <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">Reset your password</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Enter the email you signed up with and we will create a reset link.
        </p>

        <form onSubmit={requestReset} className="mt-6 space-y-4">
          {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
          {message && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
              {message}
            </div>
          )}
          <Field label="Email">
            <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="you@example.com" />
          </Field>
          <Button type="submit" className="w-full" loading={loading}>
            Send reset link
          </Button>
        </form>

        {token && (
          <form onSubmit={resetPassword} className="mt-6 space-y-4 border-t border-slate-200 pt-6 dark:border-white/10">
            <Field label="New password" hint="At least 8 characters.">
              <Input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                required
                placeholder="••••••••"
              />
            </Field>
            <Button type="submit" className="w-full" loading={loading}>
              Set new password
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          <Link to="/login" className="font-semibold text-nova-600 hover:underline dark:text-nova-300">
            Back to log in
          </Link>
        </p>
      </div>
    </div>
  );
}
