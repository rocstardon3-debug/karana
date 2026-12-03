import { useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BookMarked,
  BookOpen,
  BookText,
  ChevronRight,
  CreditCard,
  Flame,
  Headphones,
  Home,
  Languages,
  LogOut,
  Menu,
  MessageCircle,
  Mic,
  Moon,
  PenLine,
  Settings as SettingsIcon,
  Shield,
  Sparkles,
  SquarePen,
  Sun,
  TrendingUp,
  User,
  Volume2,
  X,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import { cn } from './ui';

type NavItem = { to: string; label: string; icon: ReactNode };

const PRIMARY: NavItem[] = [
  { to: '/home', label: 'Home', icon: <Home className="h-5 w-5" /> },
  { to: '/tutor', label: 'AI Tutor', icon: <MessageCircle className="h-5 w-5" /> },
  { to: '/speaking', label: 'Speaking', icon: <Mic className="h-5 w-5" /> },
  { to: '/lessons', label: 'Lessons', icon: <BookOpen className="h-5 w-5" /> },
  { to: '/progress', label: 'Progress', icon: <TrendingUp className="h-5 w-5" /> },
];

const GROUPS: { title: string; items: NavItem[] }[] = [
  { title: 'Learn', items: PRIMARY },
  {
    title: 'Practice',
    items: [
      { to: '/grammar', label: 'Grammar', icon: <PenLine className="h-5 w-5" /> },
      { to: '/vocabulary', label: 'Vocabulary', icon: <BookMarked className="h-5 w-5" /> },
      { to: '/pronunciation', label: 'Pronunciation', icon: <Volume2 className="h-5 w-5" /> },
      { to: '/translation', label: 'Translation', icon: <Languages className="h-5 w-5" /> },
    ],
  },
  {
    title: 'Skills',
    items: [
      { to: '/listening', label: 'Listening', icon: <Headphones className="h-5 w-5" /> },
      { to: '/reading', label: 'Reading', icon: <BookText className="h-5 w-5" /> },
      { to: '/writing', label: 'Writing', icon: <SquarePen className="h-5 w-5" /> },
    ],
  },
  {
    title: 'Account',
    items: [
      { to: '/profile', label: 'Profile', icon: <User className="h-5 w-5" /> },
      { to: '/settings', label: 'Settings', icon: <SettingsIcon className="h-5 w-5" /> },
      { to: '/pricing', label: 'Plans', icon: <CreditCard className="h-5 w-5" /> },
    ],
  },
];

function Logo() {
  return (
    <NavLink to="/home" className="flex items-center gap-2.5">
      <span className="relative grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-nova-500 via-violet-500 to-fuchsia-500 shadow-lg shadow-nova-500/30">
        <Sparkles className="h-5 w-5 text-white" />
      </span>
      <span className="leading-tight">
        <span className="block font-display text-base font-semibold text-slate-900 dark:text-white">Nova English</span>
        <span className="block text-[11px] font-medium uppercase tracking-widest text-nova-500">AI Teacher</span>
      </span>
    </NavLink>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const profile = user?.profile;
  const activeLabel =
    [...PRIMARY, ...GROUPS.flatMap((group) => group.items)].find((item) => location.pathname.startsWith(item.to))?.label ?? 'Nova';

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100 text-slate-900 dark:from-[#080b1c] dark:via-[#0b1024] dark:to-[#0a0e20] dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/70 bg-white/80 px-4 py-6 backdrop-blur-xl lg:flex dark:border-white/10 dark:bg-white/[0.03]">
        <div className="px-2">
          <Logo />
        </div>
        <nav className="mt-8 flex-1 space-y-6 overflow-y-auto pr-1">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">{group.title}</p>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition',
                        isActive
                          ? 'bg-nova-500/10 text-nova-600 dark:text-nova-300'
                          : 'text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/5'
                      )
                    }
                  >
                    {item.icon}
                    {item.label}
                  </NavLink>
                ))}
                {group.title === 'Account' && user?.role === 'admin' && (
                  <NavLink
                    to="/admin"
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition',
                        isActive
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300'
                          : 'text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/5'
                      )
                    }
                  >
                    <Shield className="h-5 w-5" />
                    Admin
                  </NavLink>
                )}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white/70 p-3 dark:border-white/10 dark:bg-white/5">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-nova-500 to-violet-500 text-sm font-bold text-white">
              {(user?.name ?? 'N').slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800 dark:text-white">{user?.name}</p>
              <p className="text-[11px] capitalize text-slate-500 dark:text-slate-400">
                {profile?.level ?? 'beginner'} · {profile?.plan ?? 'free'}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900/5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-rose-500/10 hover:text-rose-600 dark:bg-white/5 dark:text-slate-300"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/70 bg-white/85 px-4 py-3 backdrop-blur-xl lg:hidden dark:border-white/10 dark:bg-[#0b1024]/85">
        <Logo />
        <div className="flex items-center gap-1.5">
          <span className="flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-600 dark:text-amber-300">
            <Flame className="h-3.5 w-3.5" /> {profile?.streak ?? 0}
          </span>
          <button onClick={toggle} aria-label="Toggle theme" className="rounded-full p-2 text-slate-500 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10">
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button onClick={() => setMenuOpen(true)} aria-label="Open menu" className="rounded-full p-2 text-slate-500 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10">
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Desktop top bar */}
      <div className="sticky top-0 z-20 hidden items-center justify-between border-b border-slate-200/60 bg-white/60 px-8 py-3 backdrop-blur-xl lg:flex dark:border-white/5 dark:bg-[#0b1024]/60">
        <p className="font-display text-sm font-semibold text-slate-500 dark:text-slate-400">{activeLabel}</p>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-600 dark:text-amber-300">
            <Flame className="h-4 w-4" /> {profile?.streak ?? 0} day streak
          </span>
          <span className="rounded-full bg-nova-500/10 px-3 py-1.5 text-xs font-bold text-nova-600 dark:text-nova-300">
            {profile?.xp ?? 0} XP
          </span>
          <button onClick={toggle} aria-label="Toggle theme" className="rounded-full p-2 text-slate-500 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10">
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 lg:pb-12 lg:pl-8 lg:pt-6 lg:pr-8 lg:ml-64">
        {children}
      </main>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/70 bg-white/90 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden dark:border-white/10 dark:bg-[#0b1024]/95">
        <div className="flex items-center justify-around">
          {PRIMARY.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex min-w-14 flex-col items-center gap-1 rounded-xl px-2 py-1 text-[10px] font-semibold transition',
                  isActive ? 'text-nova-600 dark:text-nova-300' : 'text-slate-400 dark:text-slate-500'
                )
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Mobile menu sheet */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-80 max-w-[85%] flex-col bg-white p-5 shadow-2xl dark:bg-[#0d1226]">
            <div className="flex items-center justify-between">
              <p className="font-display text-lg font-semibold">Menu</p>
              <button onClick={() => setMenuOpen(false)} aria-label="Close menu" className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 flex-1 space-y-5 overflow-y-auto">
              {GROUPS.map((group) => (
                <div key={group.title}>
                  <p className="pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">{group.title}</p>
                  {group.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center justify-between rounded-xl px-2 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                    >
                      <span className="flex items-center gap-3">
                        {item.icon}
                        {item.label}
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </NavLink>
                  ))}
                </div>
              ))}
              {user?.role === 'admin' && (
                <NavLink to="/admin" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 rounded-xl bg-amber-500/10 px-2 py-2.5 text-sm font-semibold text-amber-600 dark:text-amber-300">
                  <Shield className="h-5 w-5" /> Admin panel
                </NavLink>
              )}
            </div>
            <button
              onClick={handleLogout}
              className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-rose-500/10 py-3 text-sm font-semibold text-rose-600 dark:text-rose-300"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
