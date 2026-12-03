import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Crown,
  Layers,
  Megaphone,
  Plus,
  Settings2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { LEVELS } from '../lib/constants';
import { Badge, Button, Card, EmptyState, ErrorBanner, Field, Input, SectionTitle, Select, Spinner, Textarea, cn } from '../components/ui';

type Stats = {
  users: number;
  premiumUsers: number;
  lessons: number;
  vocabulary: number;
  quizzes: number;
  conversations: number;
  speakingSessions: number;
  grammarChecks: number;
  newUsers7d: number;
  activeToday: number;
};

type LessonRow = {
  id: number;
  course_id: number;
  slug: string;
  title: string;
  level: string;
  skill: string;
  summary: string;
  duration_min: number;
  course_title: string;
  published: number;
};

type WordRow = {
  id: number;
  word: string;
  meaning: string;
  phonetic: string;
  level: string;
  category: string;
};

type QuizRow = { id: number; title: string; level: string; lesson_title: string | null };

type UserRow = {
  id: number;
  email: string;
  name: string;
  role: string;
  plan: string | null;
  level: string | null;
  streak: number | null;
  xp: number | null;
  created_at: string;
};

type Announcement = { id: number; title: string; body: string; created_at: string };

const TABS = [
  { id: 'overview', label: 'Overview', icon: <CheckCircle2 className="h-4 w-4" /> },
  { id: 'lessons', label: 'Lessons', icon: <BookOpen className="h-4 w-4" /> },
  { id: 'vocabulary', label: 'Vocabulary', icon: <Layers className="h-4 w-4" /> },
  { id: 'quizzes', label: 'Quizzes', icon: <CheckCircle2 className="h-4 w-4" /> },
  { id: 'users', label: 'Users', icon: <Users className="h-4 w-4" /> },
  { id: 'announcements', label: 'Announcements', icon: <Megaphone className="h-4 w-4" /> },
  { id: 'settings', label: 'Settings', icon: <Settings2 className="h-4 w-4" /> },
] as const;

export default function Admin() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('overview');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [stats, setStats] = useState<Stats | null>(null);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [words, setWords] = useState<WordRow[]>([]);
  const [quizzes, setQuizzes] = useState<QuizRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [courses, setCourses] = useState<{ id: number; title: string }[]>([]);

  const load = useCallback(async () => {
    setError('');
    try {
      const [s, l, w, q, u, a, st, c] = await Promise.all([
        api<Stats>('/admin/stats'),
        api<{ lessons: LessonRow[] }>('/admin/lessons'),
        api<{ vocabulary: WordRow[] }>('/admin/vocabulary'),
        api<{ quizzes: QuizRow[] }>('/admin/quizzes'),
        api<{ users: UserRow[] }>('/admin/users'),
        api<{ announcements: Announcement[] }>('/admin/announcements'),
        api<{ settings: Record<string, string> }>('/admin/settings'),
        api<{ courses: { id: number; title: string }[] }>('/courses'),
      ]);
      setStats(s);
      setLessons(l.lessons);
      setWords(w.vocabulary);
      setQuizzes(q.quizzes);
      setUsers(u.users);
      setAnnouncements(a.announcements);
      setSettings(st.settings);
      setCourses(c.courses.map((course) => ({ id: course.id, title: course.title })));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Admin</h1>
          <p className="mt-1 text-sm text-muted">Manage content, learners and app settings.</p>
        </div>
        <Badge tone="brand">Admin access</Badge>
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="-mx-1 flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition',
              tab === t.id ? 'bg-brand-600 text-white shadow-sm' : 'border border-line bg-card text-muted hover:text-ink'
            )}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {busy && <p className="text-xs text-muted">Saving…</p>}

      {tab === 'overview' && (
        stats ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              ['Learners', stats.users],
              ['Premium', stats.premiumUsers],
              ['Lessons', stats.lessons],
              ['Words', stats.vocabulary],
              ['Quizzes', stats.quizzes],
              ['Conversations', stats.conversations],
              ['Speaking', stats.speakingSessions],
              ['Grammar checks', stats.grammarChecks],
              ['New (7d)', stats.newUsers7d],
              ['Active today', stats.activeToday],
            ].map(([label, value]) => (
              <Card key={String(label)} className="p-4">
                <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
                <p className="mt-1 font-display text-2xl font-bold">{String(value)}</p>
              </Card>
            ))}
          </div>
        ) : <div className="flex justify-center py-10"><Spinner /></div>
      )}

      {tab === 'lessons' && <LessonsTab lessons={lessons} courses={courses} busy={busy} run={run} />}
      {tab === 'vocabulary' && <VocabTab words={words} busy={busy} run={run} />}
      {tab === 'quizzes' && <QuizTab quizzes={quizzes} lessons={lessons} busy={busy} run={run} />}
      {tab === 'users' && <UsersTab users={users} run={run} />}
      {tab === 'announcements' && <AnnounceTab items={announcements} busy={busy} run={run} />}
      {tab === 'settings' && <SettingsTab settings={settings} busy={busy} run={run} />}
    </div>
  );
}

/* ------------------------------- Lessons -------------------------------- */

function LessonsTab({
  lessons,
  courses,
  busy,
  run,
}: {
  lessons: LessonRow[];
  courses: { id: number; title: string }[];
  busy: boolean;
  run: (fn: () => Promise<unknown>) => Promise<void>;
}) {
  const [form, setForm] = useState({
    course_id: '',
    slug: '',
    title: '',
    level: 'beginner',
    skill: 'speaking',
    summary: '',
    duration_min: '10',
  });

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <SectionTitle title="Add a lesson" subtitle="Content is written as JSON sections." />
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await api('/admin/lessons', {
                method: 'POST',
                body: {
                  course_id: Number(form.course_id),
                  slug: form.slug,
                  title: form.title,
                  level: form.level,
                  skill: form.skill,
                  summary: form.summary,
                  duration_min: Number(form.duration_min),
                  content: JSON.stringify({
                    sections: [{ heading: form.title, body: form.summary, examples: [] }],
                  }),
                },
              });
              setForm({ ...form, slug: '', title: '', summary: '' });
            });
          }}
        >
          <Field label="Course">
            <Select value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })} required>
              <option value="">Choose course</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </Select>
          </Field>
          <Field label="Level">
            <Select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
              {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
            </Select>
          </Field>
          <Field label="Title">
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={3} />
          </Field>
          <Field label="Slug" hint="lowercase-with-dashes">
            <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required pattern="[a-z0-9-]{3,}" />
          </Field>
          <Field label="Skill">
            <Input value={form.skill} onChange={(e) => setForm({ ...form, skill: e.target.value })} />
          </Field>
          <Field label="Minutes">
            <Input type="number" min={1} max={120} value={form.duration_min} onChange={(e) => setForm({ ...form, duration_min: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Summary / body">
              <Textarea rows={3} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" loading={busy} icon={<Plus className="h-4 w-4" />}>Create lesson</Button>
          </div>
        </form>
      </Card>

      <Card className="divide-y divide-line p-0">
        {lessons.length === 0 && <EmptyState title="No lessons yet" body="Create your first lesson above." />}
        {lessons.map((lesson) => (
          <div key={lesson.id} className="flex items-center gap-3 p-3.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{lesson.title}</p>
              <p className="truncate text-xs text-muted">
                {lesson.course_title} · {lesson.level} · {lesson.duration_min} min · /{lesson.slug}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={<Trash2 className="h-4 w-4" />}
              onClick={() => void run(() => api(`/admin/lessons/${lesson.id}`, { method: 'DELETE' }))}
            >
              <span className="sr-only">Delete</span>
            </Button>
          </div>
        ))}
      </Card>
    </div>
  );
}

/* ------------------------------ Vocabulary ------------------------------ */

function VocabTab({
  words,
  busy,
  run,
}: {
  words: WordRow[];
  busy: boolean;
  run: (fn: () => Promise<unknown>) => Promise<void>;
}) {
  const [form, setForm] = useState({ word: '', meaning: '', phonetic: '', level: 'beginner', category: 'everyday' });

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <SectionTitle title="Add a word" />
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await api('/admin/vocabulary', { method: 'POST', body: { ...form } });
              setForm({ ...form, word: '', meaning: '', phonetic: '' });
            });
          }}
        >
          <Field label="Word">
            <Input value={form.word} onChange={(e) => setForm({ ...form, word: e.target.value })} required />
          </Field>
          <Field label="Phonetic">
            <Input value={form.phonetic} onChange={(e) => setForm({ ...form, phonetic: e.target.value })} placeholder="/ˈwɜːd/" />
          </Field>
          <Field label="Meaning">
            <Input value={form.meaning} onChange={(e) => setForm({ ...form, meaning: e.target.value })} required />
          </Field>
          <Field label="Level">
            <Select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
              {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" loading={busy} icon={<Plus className="h-4 w-4" />}>Add word</Button>
          </div>
        </form>
      </Card>

      <Card className="divide-y divide-line p-0">
        {words.length === 0 && <EmptyState title="No words yet" body="Add words to build the vocabulary bank." />}
        {words.slice(0, 60).map((w) => (
          <div key={w.id} className="flex items-center gap-3 p-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{w.word} <span className="text-xs font-normal text-muted">{w.phonetic}</span></p>
              <p className="truncate text-xs text-muted">{w.meaning}</p>
            </div>
            <Badge>{w.level}</Badge>
            <Button variant="ghost" size="sm" onClick={() => void run(() => api(`/admin/vocabulary/${w.id}`, { method: 'DELETE' }))}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </Card>
      {words.length > 60 && <p className="text-xs text-muted">Showing the first 60 of {words.length} words.</p>}
    </div>
  );
}

/* -------------------------------- Quizzes -------------------------------- */

function QuizTab({
  quizzes,
  lessons,
  busy,
  run,
}: {
  quizzes: QuizRow[];
  lessons: LessonRow[];
  busy: boolean;
  run: (fn: () => Promise<unknown>) => Promise<void>;
}) {
  const [form, setForm] = useState({ title: '', level: 'beginner', lesson_id: '' });

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <SectionTitle title="Create a quiz" subtitle="Questions are stored as JSON." />
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await api('/admin/quizzes', {
                method: 'POST',
                body: {
                  title: form.title,
                  level: form.level,
                  lesson_id: form.lesson_id ? Number(form.lesson_id) : null,
                  questions: JSON.stringify([
                    { q: 'Sample question?', options: ['Option A', 'Option B', 'Option C'], answer: 0, why: 'Because it is correct.' },
                  ]),
                },
              });
              setForm({ ...form, title: '' });
            });
          }}
        >
          <Field label="Title">
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={3} />
          </Field>
          <Field label="Level">
            <Select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
              {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
            </Select>
          </Field>
          <Field label="Attach to lesson">
            <Select value={form.lesson_id} onChange={(e) => setForm({ ...form, lesson_id: e.target.value })}>
              <option value="">Standalone quiz</option>
              {lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
            </Select>
          </Field>
          <div className="flex items-end">
            <Button type="submit" loading={busy} icon={<Plus className="h-4 w-4" />}>Create quiz</Button>
          </div>
        </form>
      </Card>

      <Card className="divide-y divide-line p-0">
        {quizzes.length === 0 && <EmptyState title="No quizzes yet" />}
        {quizzes.map((q) => (
          <div key={q.id} className="flex items-center gap-3 p-3.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{q.title}</p>
              <p className="text-xs text-muted">{q.level}{q.lesson_title ? ` · ${q.lesson_title}` : ''}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => void run(() => api(`/admin/quizzes/${q.id}`, { method: 'DELETE' }))}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </Card>
    </div>
  );
}

/* --------------------------------- Users --------------------------------- */

function UsersTab({ users, run }: { users: UserRow[]; run: (fn: () => Promise<unknown>) => Promise<void> }) {
  const [query, setQuery] = useState('');
  const filtered = users.filter((u) =>
    `${u.name} ${u.email}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <Input placeholder="Search learners by name or email" value={query} onChange={(e) => setQuery(e.target.value)} />

      <Card className="divide-y divide-line p-0">
        {filtered.length === 0 && <EmptyState title="No learners found" />}
        {filtered.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center gap-2 p-3.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{u.name}</p>
              <p className="truncate text-xs text-muted">{u.email}</p>
            </div>
            <Badge tone={u.role === 'admin' ? 'brand' : undefined}>{u.role}</Badge>
            <Badge tone={u.plan === 'premium' ? 'success' : undefined}>{u.plan ?? 'free'}</Badge>
            <span className="text-xs text-muted">{u.streak ?? 0}d streak</span>
            <Button
              size="sm"
              variant="outline"
              icon={<Crown className="h-3.5 w-3.5" />}
              onClick={() =>
                void run(() =>
                  api(`/admin/users/${u.id}`, {
                    method: 'PUT',
                    body: { plan: u.plan === 'premium' ? 'free' : 'premium' },
                  })
                )
              }
            >
              {u.plan === 'premium' ? 'Downgrade' : 'Upgrade'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void run(() =>
                  api(`/admin/users/${u.id}`, {
                    method: 'PUT',
                    body: { role: u.role === 'admin' ? 'user' : 'admin' },
                  })
                )
              }
            >
              {u.role === 'admin' ? 'Make learner' : 'Make admin'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void run(() => api(`/admin/users/${u.id}`, { method: 'DELETE' }))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </Card>
    </div>
  );
}

/* ----------------------------- Announcements ----------------------------- */

function AnnounceTab({
  items,
  busy,
  run,
}: {
  items: Announcement[];
  busy: boolean;
  run: (fn: () => Promise<unknown>) => Promise<void>;
}) {
  const [form, setForm] = useState({ title: '', body: '' });

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <SectionTitle title="New announcement" subtitle="Shown to learners on their dashboard." />
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await api('/admin/announcements', { method: 'POST', body: form });
              setForm({ title: '', body: '' });
            });
          }}
        >
          <Field label="Title">
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={2} />
          </Field>
          <Field label="Message">
            <Textarea rows={3} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} required minLength={2} />
          </Field>
          <Button type="submit" loading={busy} icon={<Megaphone className="h-4 w-4" />}>Publish</Button>
        </form>
      </Card>

      <Card className="divide-y divide-line p-0">
        {items.length === 0 && <EmptyState title="No announcements" />}
        {items.map((a) => (
          <div key={a.id} className="flex items-start gap-3 p-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{a.title}</p>
              <p className="text-xs text-muted">{a.body}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => void run(() => api(`/admin/announcements/${a.id}`, { method: 'DELETE' }))}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </Card>
    </div>
  );
}

/* -------------------------------- Settings ------------------------------- */

function SettingsTab({
  settings,
  busy,
  run,
}: {
  settings: Record<string, string>;
  busy: boolean;
  run: (fn: () => Promise<unknown>) => Promise<void>;
}) {
  const [draft, setDraft] = useState(settings);
  const [key, setKey] = useState('');

  useEffect(() => setDraft(settings), [settings]);

  const entries = Object.entries(draft);

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <SectionTitle title="Application settings" subtitle="Stored server-side; never exposed as secrets." />
        <div className="space-y-3">
          {entries.length === 0 && <p className="text-sm text-muted">No settings yet. Add the first key below.</p>}
          {entries.map(([k, v]) => (
            <div key={k} className="grid gap-2 sm:grid-cols-[200px_1fr] sm:items-center">
              <span className="font-mono text-xs text-muted">{k}</span>
              <Input value={v} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
            </div>
          ))}
          <div className="flex gap-2">
            <Input placeholder="new_setting_key" value={key} onChange={(e) => setKey(e.target.value)} />
            <Button
              variant="outline"
              onClick={() => {
                if (!key.trim()) return;
                setDraft({ ...draft, [key.trim()]: '' });
                setKey('');
              }}
            >
              Add key
            </Button>
          </div>
          <Button
            loading={busy}
            onClick={() => void run(() => api('/admin/settings', { method: 'PUT', body: { settings: draft } }))}
          >
            Save settings
          </Button>
        </div>
      </Card>
    </div>
  );
}
