import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Loader2, X } from 'lucide-react';

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/* --------------------------------- Button -------------------------------- */

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
};

const VARIANTS: Record<string, string> = {
  primary:
    'bg-gradient-to-r from-nova-500 to-violet-500 text-white shadow-lg shadow-nova-500/25 hover:from-nova-400 hover:to-violet-400 active:scale-[.98]',
  secondary:
    'bg-slate-900/5 text-slate-800 hover:bg-slate-900/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/15',
  ghost: 'text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10',
  outline:
    'border border-slate-200 text-slate-700 hover:border-nova-400 hover:text-nova-600 dark:border-white/15 dark:text-slate-200 dark:hover:border-nova-400',
  danger: 'bg-rose-500 text-white hover:bg-rose-600',
};

const SIZES: Record<string, string> = {
  sm: 'h-9 px-3.5 text-sm',
  md: 'h-11 px-5 text-sm',
  lg: 'h-13 px-6 text-base',
};

export function Button({ variant = 'primary', size = 'md', loading, icon, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className
      )}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

/* ---------------------------------- Card --------------------------------- */

export function Card({ className, children, as: Tag = 'div' }: { className?: string; children: ReactNode; as?: 'div' | 'section' | 'article' }) {
  return (
    <Tag
      className={cn(
        'rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm shadow-slate-200/40 backdrop-blur transition-colors dark:border-white/10 dark:bg-white/[0.04] dark:shadow-black/20',
        className
      )}
    >
      {children}
    </Tag>
  );
}

export function SectionTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export type BadgeTone = 'nova' | 'mint' | 'sun' | 'rose' | 'slate' | 'brand' | 'success' | 'warning' | 'danger';

export function Badge({ children, tone = 'nova', className }: { children: ReactNode; tone?: BadgeTone; className?: string }) {
  const tones: Record<string, string> = {
    nova: 'bg-nova-500/10 text-nova-600 dark:text-nova-300',
    brand: 'bg-nova-500/10 text-nova-600 dark:text-nova-300',
    mint: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
    success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
    sun: 'bg-amber-500/10 text-amber-600 dark:text-amber-300',
    warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-300',
    rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-300',
    danger: 'bg-rose-500/10 text-rose-600 dark:text-rose-300',
    slate: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
  };
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', tones[tone], className)}>
      {children}
    </span>
  );
}

export function Progress({ value, className, tone = 'nova' }: { value: number; className?: string; tone?: 'nova' | 'mint' | 'sun' }) {
  const safe = Math.max(0, Math.min(100, Math.round(Number.isFinite(value) ? value : 0)));
  const tones: Record<string, string> = {
    nova: 'from-nova-500 to-violet-500',
    mint: 'from-emerald-400 to-teal-500',
    sun: 'from-amber-400 to-orange-500',
  };
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10', className)}>
      <div className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-500', tones[tone])} style={{ width: `${safe}%` }} />
    </div>
  );
}

export function Spinner({ label, className }: { label?: string; className?: string }) {
  return (
    <div className={cn('flex items-center justify-center gap-3 py-10 text-sm text-slate-500 dark:text-slate-400', className)}>
      <Loader2 className="h-5 w-5 animate-spin text-nova-500" />
      {label}
    </div>
  );
}

export function EmptyState({ icon, title, description, body, action }: { icon?: ReactNode; title: string; description?: string; body?: string; action?: ReactNode }) {
  const copy = description ?? body;
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-white/15">
      {icon && <div className="mb-3 text-nova-500">{icon}</div>}
      <p className="font-semibold text-slate-800 dark:text-white">{title}</p>
      {copy && <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{copy}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
        {icon && <span className="text-nova-500">{icon}</span>}
      </div>
      <p className="mt-2 font-display text-2xl font-semibold text-slate-900 dark:text-white">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </Card>
  );
}

export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button onClick={onDismiss} aria-label="Dismiss" className="rounded-full p-0.5 hover:bg-rose-500/10">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function NoticeBanner({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200">
      <p className="font-semibold">{title}</p>
      <div className="mt-1 text-amber-700/90 dark:text-amber-200/80">{children}</div>
    </div>
  );
}

/* --------------------------------- Fields -------------------------------- */

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{hint}</span>}
    </label>
  );
}

const inputClass =
  'w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-nova-400 focus:ring-2 focus:ring-nova-500/20 dark:border-white/15 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-500';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputClass, props.className)} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(inputClass, 'min-h-28 resize-y', props.className)} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(inputClass, 'pr-8', props.className)} />;
}

/* --------------------------------- Modal --------------------------------- */

export function Modal({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-4 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[65vh] overflow-y-auto">{children}</div>
        {footer && <div className="mt-5 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}
