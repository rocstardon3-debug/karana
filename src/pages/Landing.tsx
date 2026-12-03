import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Flame, Mic, Moon, Sparkles, Star, Sun, Volume2 } from 'lucide-react';
import { useTheme } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { Button } from '../components/ui';

const FEATURES = [
  {
    icon: <Mic className="h-5 w-5" />,
    title: 'Speak out loud',
    body: 'Talk to Nova with your real voice. She listens, replies and corrects you in seconds.',
  },
  {
    icon: <Volume2 className="h-5 w-5" />,
    title: 'Sound natural',
    body: 'Pronunciation practice with instant feedback on the words you find difficult.',
  },
  {
    icon: <BookOpen className="h-5 w-5" />,
    title: 'Lessons that build up',
    body: 'Sixteen guided lessons from greetings to interviews, with quizzes after each one.',
  },
  {
    icon: <Flame className="h-5 w-5" />,
    title: 'Daily habit',
    body: 'Streaks, XP and a weekly target keep your five-minute practice going every day.',
  },
];

export default function Landing() {
  const { theme, toggle } = useTheme();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-slate-50 to-nova-50 text-slate-900 dark:from-[#070a19] dark:via-[#0b1024] dark:to-[#131a3d] dark:text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-nova-500 via-violet-500 to-fuchsia-500 shadow-lg shadow-nova-500/30">
            <Sparkles className="h-5 w-5 text-white" />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-base font-semibold">Nova English AI</span>
            <span className="block text-[11px] font-medium uppercase tracking-widest text-nova-500">Your AI English teacher</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggle}
            aria-label="Toggle theme"
            className="rounded-full p-2 text-slate-500 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <Link to={user ? '/home' : '/login'}>
            <Button variant="ghost" size="sm">
              {user ? 'Open app' : 'Log in'}
            </Button>
          </Link>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-10 pt-8 lg:grid-cols-2 lg:pt-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-nova-500/20 bg-nova-500/10 px-3 py-1.5 text-xs font-semibold text-nova-600 dark:text-nova-300">
              <Star className="h-3.5 w-3.5" /> Built for Indian learners
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Speak English
              <span className="block bg-gradient-to-r from-nova-500 via-violet-500 to-fuchsia-500 bg-clip-text text-transparent">
                with confidence.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Nova is your personal AI English teacher. Practise real conversations by voice, fix your grammar, learn a
              new word every day and follow a plan built around your level and your goal.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to={user ? '/home' : '/onboarding'}>
                <Button size="lg" icon={<ArrowRight className="h-4 w-4" />}>
                  Start learning free
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline">
                  I already have an account
                </Button>
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap gap-5 text-sm text-slate-500 dark:text-slate-400">
              <span>✓ Telugu, Hindi, Tamil, Kannada, Malayalam support</span>
              <span>✓ Works on any phone</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -inset-6 rounded-[3rem] bg-gradient-to-tr from-nova-500/20 via-violet-500/20 to-fuchsia-500/20 blur-2xl" />
            <div className="relative rounded-[2rem] border border-white/60 bg-white/80 p-5 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.06]">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-nova-500 to-violet-500 font-display text-lg font-bold text-white">
                  N
                </span>
                <div>
                  <p className="text-sm font-semibold">Nova</p>
                  <p className="text-xs text-emerald-500">● Online · your AI teacher</p>
                </div>
              </div>
              <div className="mt-5 space-y-3 text-sm">
                <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-3 dark:bg-white/10">
                  Hi! Tell me about your morning. What did you eat for breakfast?
                </div>
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-nova-500 px-4 py-3 text-white">
                  I eat idli and chutney. Then I go to college.
                </div>
                <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-3 dark:bg-white/10">
                  Lovely! Small fix: <span className="font-semibold text-emerald-600 dark:text-emerald-300">“I ate idli and chutney.”</span>{' '}
                  Use the past tense because your breakfast is finished. Now tell me: what time do you leave for college?
                </div>
              </div>
              <div className="mt-5 flex items-center justify-center gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-nova-500/10 text-nova-500">
                  <Volume2 className="h-5 w-5" />
                </span>
                <span className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-nova-500 to-violet-500 text-white shadow-lg shadow-nova-500/40">
                  <Mic className="h-7 w-7" />
                </span>
                <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-500/10 text-emerald-500">
                  <Flame className="h-5 w-5" />
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="text-center font-display text-2xl font-semibold sm:text-3xl">Everything you need to speak</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-3xl border border-slate-200/70 bg-white/80 p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.04]"
              >
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-nova-500/10 text-nova-500">{feature.icon}</span>
                <p className="mt-4 font-semibold">{feature.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 pb-20">
          <div className="rounded-[2rem] bg-gradient-to-r from-nova-600 via-violet-600 to-fuchsia-600 p-8 text-center text-white shadow-2xl shadow-nova-500/30 sm:p-12">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">Your first conversation is free</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-white/85">
              Two minutes of setup and Nova builds a learning plan for your level, your goal and the time you can spare
              each day.
            </p>
            <Link to="/onboarding" className="mt-6 inline-block">
              <Button size="lg" className="bg-white text-nova-700 hover:bg-white/90">
                Create my learning plan
              </Button>
            </Link>
          </div>
          <p className="mt-8 text-center text-xs text-slate-500 dark:text-slate-500">
            Nova English AI · Original app, lessons and artwork. Voice features use your browser’s speech engine.
          </p>
        </section>
      </main>
    </div>
  );
}
