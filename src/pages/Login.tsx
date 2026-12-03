import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Button, ErrorBanner, Field, Input } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [google, setGoogle] = useState(false);

  useEffect(() => {
    api<{ configured: boolean }>('/auth/google/status')
      .then((data) => setGoogle(data.configured))
      .catch(() => setGoogle(false));
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await login(identifier.trim(), password);
      navigate(user.profile?.onboarding_complete ? '/home' : '/onboarding');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-nova-50 px-4 py-10 dark:from-[#070a19] dark:via-[#0b1024] dark:to-[#141b3f]">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2.5">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-nova-500 via-violet-500 to-fuchsia-500 shadow-lg shadow-nova-500/30">
            <Sparkles className="h-5 w-5 text-white" />
          </span>
          <span className="font-display text-lg font-semibold text-slate-900 dark:text-white">Nova English AI</span>
        </Link>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-200/50 dark:border-white/10 dark:bg-white/[0.05] dark:shadow-black/30">
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Log in with your email or your name.</p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
            <Field label="Email or name">
              <Input
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder="you@example.com"
                autoComplete="username"
                required
              />
            </Field>
            <Field label="Password">
              <Input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </Field>
            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-xs font-semibold text-nova-600 hover:underline dark:text-nova-300">
                Forgot password?
              </Link>
            </div>
            <Button type="submit" className="w-full" loading={loading} size="lg">
              Log in
            </Button>
          </form>

          {google && (
            <a href="/api/auth/google" className="mt-3 block">
              <Button variant="outline" className="w-full" size="lg">
                Continue with Google
              </Button>
            </a>
          )}

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            New to Nova?{' '}
            <Link to="/onboarding" className="font-semibold text-nova-600 hover:underline dark:text-nova-300">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
