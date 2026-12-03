import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, LogOut, ShieldAlert, Trash2, UserRound } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { DAILY_MINUTES, GOALS, LANGUAGES, LEVELS, labelForLanguage, labelForLevel } from '../lib/constants';
import { Badge, Button, Card, ErrorBanner, Field, Input, Modal, SectionTitle, Select } from '../components/ui';

type UserPayload = { user: unknown };

export default function Profile() {
  const { user, setUser, logout, refresh } = useAuth();
  const navigate = useNavigate();
  const profile = user?.profile;

  const [name, setName] = useState(user?.name ?? '');
  const [nativeLanguage, setNativeLanguage] = useState(profile?.native_language ?? 'telugu');
  const [level, setLevel] = useState(profile?.level ?? 'beginner');
  const [goal, setGoal] = useState(profile?.goal ?? 'speak_fluently');
  const [dailyMinutes, setDailyMinutes] = useState(Number(profile?.daily_minutes ?? 10));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  async function save() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const data = await api<UserPayload>('/profile', {
        method: 'PATCH',
        body: { name, nativeLanguage, level, goal, dailyMinutes },
      });
      setUser(data.user as never);
      setSaved(true);
      await refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    setError(null);
    try {
      await api('/account', { method: 'DELETE', body: { password: deletePassword, confirmEmail: user?.email ?? '' } });
      await logout();
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  if (!user) return null;

  return (
    <div className="space-y-5">
      <SectionTitle title="Profile" subtitle="Your account and learning identity." />

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-nova-500 to-violet-500 text-xl font-black text-white">
            {user.name?.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <p className="text-lg font-bold">{user.name}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <Badge tone={profile?.plan === 'premium' ? 'sun' : 'slate'}>
                <Crown className="h-3 w-3" /> {profile?.plan === 'premium' ? 'Premium' : 'Free'}
              </Badge>
              <Badge tone="nova">{labelForLevel(profile?.level)}</Badge>
              {user.role === 'admin' && <Badge tone="rose">Admin</Badge>}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate('/pricing')} icon={<Crown className="h-4 w-4" />}>
            {profile?.plan === 'premium' ? 'Manage plan' : 'Upgrade'}
          </Button>
          <Button variant="ghost" onClick={() => void logout()} icon={<LogOut className="h-4 w-4" />}>Sign out</Button>
        </div>
      </Card>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      {saved && (
        <div className="rounded-2xl border border-emerald-300/60 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200">
          Profile updated.
        </div>
      )}

      <Card className="space-y-4">
        <p className="flex items-center gap-2 font-semibold"><UserRound className="h-4 w-4" /> Learning profile</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name">
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field label="Email" hint="Contact support to change your email.">
            <Input value={user.email} disabled />
          </Field>
          <Field label="Native language">
            <Select value={nativeLanguage} onChange={(event) => setNativeLanguage(event.target.value)}>
              {LANGUAGES.map((language) => (
                <option key={language.value} value={language.value}>{language.label} · {language.native}</option>
              ))}
            </Select>
          </Field>
          <Field label="English level">
            <Select value={level} onChange={(event) => setLevel(event.target.value)}>
              {LEVELS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>
          </Field>
          <Field label="Learning goal">
            <Select value={goal} onChange={(event) => setGoal(event.target.value)}>
              {GOALS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>
          </Field>
          <Field label="Daily goal">
            <Select value={String(dailyMinutes)} onChange={(event) => setDailyMinutes(Number(event.target.value))}>
              {DAILY_MINUTES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>
          </Field>
        </div>
        <Button loading={saving} onClick={() => void save()}>Save changes</Button>
        <p className="text-xs text-slate-400">
          Currently studying {labelForLevel(profile?.level)} English from {labelForLanguage(profile?.native_language)}.
        </p>
      </Card>

      <Card className="space-y-3 border-rose-200/70 dark:border-rose-400/20">
        <p className="flex items-center gap-2 font-semibold text-rose-600 dark:text-rose-300">
          <ShieldAlert className="h-4 w-4" /> Delete account
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          This permanently removes your conversations, progress and saved words. This cannot be undone.
        </p>
        <Button variant="danger" onClick={() => setDeleteOpen(true)} icon={<Trash2 className="h-4 w-4" />}>Delete my account</Button>
      </Card>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Confirm account deletion"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="danger" loading={deleting} onClick={() => void deleteAccount()}>Delete account</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Enter your password to confirm. Your account and all learning data will be deleted.
        </p>
        <div className="mt-3">
          <Field label="Password">
            <Input type="password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} placeholder="••••••••" />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
