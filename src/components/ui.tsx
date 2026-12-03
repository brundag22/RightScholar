import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Loader2, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { t } from '../i18n/ui';
import type { Lang } from '../types';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`glass-card p-5 sm:p-6 ${className}`}>{children}</div>;
}

export function PageHeader({ title, subtitle, action, children }: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        <h1 className="font-sans text-2xl font-extrabold tracking-tight text-main sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-muted">{subtitle}</p>}
        {children}
      </div>
      {action}
    </header>
  );
}

export function StatCard({ label, value, icon, hint, tone = 'indigo' }: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  hint?: string;
  tone?: 'indigo' | 'emerald' | 'amber' | 'slate' | 'rose' | 'navy';
}) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
    slate: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
    navy: 'bg-navy-100 text-navy-700 dark:bg-navy-700/40 dark:text-navy-100',
  };
  return (
    <Card className="flex items-center gap-4">
      {icon && <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>{icon}</span>}
      <div className="min-w-0">
        <div className="font-sans text-xl font-extrabold text-main sm:text-2xl">{value}</div>
        <div className="truncate text-xs font-medium text-muted">{label}</div>
        {hint && <div className="mt-0.5 text-[11px] text-muted">{hint}</div>}
      </div>
    </Card>
  );
}

export function Badge({ children, tone = 'slate', className = '' }: {
  children: ReactNode;
  tone?: 'slate' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'navy';
  className?: string;
}) {
  const tones = {
    slate: 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300',
    indigo: 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-400/25 dark:bg-indigo-400/10 dark:text-indigo-200',
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-200',
    amber: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-200',
    rose: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-200',
    navy: 'border-navy-200 bg-navy-50 text-navy-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200',
  };
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${tones[tone]} ${className}`}>{children}</span>;
}

export function EmptyState({ title, description, action, lang }: {
  title: string;
  description?: string;
  action?: ReactNode;
  lang: Lang;
}) {
  return (
    <Card className="flex flex-col items-center px-6 py-12 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300">
        <AlertCircle size={22} />
      </span>
      <h3 className="text-sm font-bold text-main">{title}</h3>
      {description && <p className="mt-2 max-w-md text-xs leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
      {!description && <p className="mt-2 text-[11px] text-muted">{t(lang, 'empty')}</p>}
    </Card>
  );
}

export function LoadingState({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted" role="status" aria-live="polite">
      <Loader2 size={18} className="animate-spin text-indigo-500" />
      {label ?? t('en', 'loading')}
    </div>
  );
}

export function ErrorState({ message, onRetry, lang }: { message: string; onRetry?: () => void; lang: Lang }) {
  return (
    <Card className="border-rose-200 bg-rose-50/60 text-center dark:border-rose-400/20 dark:bg-rose-400/5">
      <p className="text-sm font-semibold text-rose-700 dark:text-rose-200">{message || t(lang, 'error')}</p>
      {onRetry && <button type="button" onClick={onRetry} className="btn-ghost mt-4">{t(lang, 'retry')}</button>}
    </Card>
  );
}

export function ProgressBar({ value, tone = 'indigo', className = '' }: { value: number; tone?: 'indigo' | 'emerald'; className?: string }) {
  return (
    <div className={`h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10 ${className}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div
        className={`h-full rounded-full ${tone === 'indigo' ? 'bg-indigo-600 dark:bg-indigo-400' : 'bg-emerald-500'}`}
        initial={false}
        animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        transition={{ duration: 0.3 }}
      />
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-navy-900"
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold text-main">{title}</h2>
              <button type="button" onClick={onClose} className="btn-ghost !px-2 !py-1.5" aria-label="Close">
                <X size={16} />
              </button>
            </div>
            {children}
            {footer && <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4 dark:border-white/10">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Tabs<T extends string>({ items, value, onChange }: {
  items: Array<{ key: T; label: string; count?: number }>;
  value: T;
  onChange: (key: T) => void;
}) {
  return (
    <div className="hide-scrollbar mb-5 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-white/10" role="tablist">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          role="tab"
          aria-selected={value === item.key}
          onClick={() => onChange(item.key)}
          className={`relative flex shrink-0 items-center gap-2 px-4 py-3 text-sm font-semibold transition ${value === item.key ? 'text-indigo-600 dark:text-indigo-300' : 'text-muted hover:text-main'}`}
        >
          {item.label}
          {item.count !== undefined && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] dark:bg-white/10">{item.count}</span>}
          {value === item.key && <motion.span layoutId="tab-underline" className="absolute inset-x-0 -bottom-px h-0.5 bg-indigo-600 dark:bg-indigo-400" />}
        </button>
      ))}
    </div>
  );
}

export function SampleNote({ lang, className = '' }: { lang: Lang; className?: string }) {
  return (
    <p className={`flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-[11px] leading-relaxed text-amber-800 dark:border-amber-400/20 dark:bg-amber-400/5 dark:text-amber-200 ${className}`}>
      <AlertCircle size={14} className="mt-0.5 shrink-0" />
      <span>{t(lang, 'disclaimer')}</span>
    </p>
  );
}

export function SectionTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
