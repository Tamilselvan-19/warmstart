import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import clsx, { type ClassValue } from 'clsx';
import { AlertCircle, Check, Info, Loader2, X } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import { useApp } from '../context/AppContext';
import { initials, scoreColor } from '../lib/format';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'dark' | 'sage' | 'danger' | 'link';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-white shadow-[0_1px_0_rgba(255,255,255,0.18)_inset,0_8px_20px_-12px_rgba(233,78,43,0.7)] hover:bg-accent-dark active:bg-accent-ink',
  secondary: 'border border-line bg-surface text-ink-800 shadow-sm hover:border-ink-300 hover:bg-ink-50',
  ghost: 'text-ink-600 hover:bg-ink-100/80 hover:text-ink-900',
  dark: 'bg-ink-950 text-paper shadow-sm hover:bg-ink-800',
  sage: 'bg-sage text-white shadow-sm hover:bg-sage-dark',
  danger: 'bg-accent-soft text-accent-ink hover:bg-[#f7d2c7]',
  link: 'text-accent-ink underline decoration-accent/30 underline-offset-4 hover:decoration-accent',
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 rounded-lg px-3 text-[12.5px]',
  md: 'h-10 gap-2 rounded-xl px-4 text-sm',
  lg: 'h-12 gap-2.5 rounded-xl px-5 text-[15px]',
  icon: 'h-9 w-9 rounded-lg',
};

export function buttonStyles({
  variant = 'secondary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(
    'focus-ring inline-flex select-none items-center justify-center whitespace-nowrap font-medium transition-colors disabled:pointer-events-none disabled:opacity-50',
    buttonVariants[variant],
    buttonSizes[size],
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'secondary', size = 'md', loading, icon, children, disabled, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={buttonStyles({ variant, size, className })}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export function Card({
  children,
  className,
  id,
  as: Tag = 'div',
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  as?: 'div' | 'article' | 'section' | 'aside';
}) {
  return <Tag id={id} className={cn('rounded-2xl border border-line/90 bg-surface shadow-card', className)}>{children}</Tag>;
}

type BadgeTone = 'neutral' | 'accent' | 'sage' | 'gold' | 'sky' | 'ink' | 'outline';

const badgeTones: Record<BadgeTone, string> = {
  neutral: 'bg-ink-100/80 text-ink-600 border-transparent',
  accent: 'bg-accent-soft text-accent-ink border-transparent',
  sage: 'bg-sage-soft text-sage-dark border-transparent',
  gold: 'bg-gold-soft text-[#71500a] border-transparent',
  sky: 'bg-sky-soft text-[#2b536e] border-transparent',
  ink: 'bg-ink-950 text-ink-100 border-transparent',
  outline: 'border-line bg-transparent text-ink-500',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
  dot = false,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none',
        badgeTones[tone],
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" /> : null}
      {children}
    </span>
  );
}

const avatarColors = [
  'bg-[#E7D9C6] text-[#59442b]',
  'bg-[#DCE8DE] text-[#2f5f45]',
  'bg-[#E4E0F0] text-[#4f4770]',
  'bg-[#F0DFD8] text-[#7d3b2a]',
  'bg-[#DDE8EE] text-[#2e5871]',
  'bg-[#EDE3C9] text-[#6a5217]',
];

function hashName(name: string): number {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) hash = (hash * 31 + name.charCodeAt(index)) % 997;
  return hash;
}

export function Avatar({
  name,
  size = 'md',
  className,
  square = false,
}: {
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  square?: boolean;
}) {
  const sizes = {
    xs: 'h-7 w-7 text-[10px]',
    sm: 'h-9 w-9 text-[11px]',
    md: 'h-11 w-11 text-sm',
    lg: 'h-14 w-14 text-lg',
    xl: 'h-20 w-20 text-2xl',
  };
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center font-semibold tracking-wide',
        square ? 'rounded-xl' : 'rounded-full',
        avatarColors[hashName(name) % avatarColors.length],
        sizes[size],
        className,
      )}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function ScoreRing({
  score,
  size = 64,
  stroke = 5,
  showBand = false,
  className,
}: {
  score: number;
  size?: number;
  stroke?: number;
  showBand?: boolean;
  className?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(100, score));
  const color = scoreColor(score);
  return (
    <div className={cn('relative inline-grid shrink-0 place-items-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={`Match score ${score} out of 100`}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#EDE6DA" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (progress / 100) * circumference}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute text-center leading-none">
        <span className="tabular text-[15px] font-semibold text-ink-900" style={{ fontSize: size >= 72 ? 22 : 15 }}>
          {score}
        </span>
        {showBand ? <span className="mt-1 block text-[9px] uppercase tracking-wider text-ink-400">match</span> : null}
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
  optional,
  className,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  optional?: boolean;
  className?: string;
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-[12.5px] font-medium text-ink-700">{label}</span>
        {optional ? <span className="text-[10.5px] text-ink-400">Optional</span> : null}
      </span>
      {children}
      {error ? <span className="mt-1.5 block text-[11.5px] text-accent-ink">{error}</span> : null}
      {hint ? <span className="mt-1.5 block text-[11.5px] leading-5 text-ink-400">{hint}</span> : null}
    </label>
  );
}

const inputBase =
  'focus-ring w-full rounded-xl border border-line bg-surface px-3.5 text-[13.5px] text-ink-900 placeholder:text-ink-300 transition-colors hover:border-ink-300 focus:border-accent/50 disabled:bg-ink-50 disabled:text-ink-400';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn(inputBase, 'h-10', className)} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, ...props },
  ref,
) {
  return <textarea ref={ref} className={cn(inputBase, 'resize-y py-2.5 leading-6', className)} {...props} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...props },
  ref,
) {
  return (
    <select ref={ref} className={cn(inputBase, 'h-10 cursor-pointer appearance-none pr-9', className)} {...props}>
      {children}
    </select>
  );
});

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('group flex cursor-pointer items-start gap-3', className)}>
      <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-line bg-surface transition-colors checked:border-sage checked:bg-sage focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage/40"
        />
        <Check className="pointer-events-none absolute h-3.5 w-3.5 text-white opacity-0 peer-checked:opacity-100" strokeWidth={3} />
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-ink-800 group-hover:text-ink-950">{label}</span>
        {description ? <span className="mt-0.5 block text-[11.5px] leading-5 text-ink-400">{description}</span> : null}
      </span>
    </label>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" aria-label="Close dialog" className="absolute inset-0 bg-ink-950/55 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={cn(
          'relative max-h-[92vh] w-full animate-scale-in overflow-auto rounded-t-2xl border border-line bg-surface shadow-lift sm:rounded-2xl',
          { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' }[size],
        )}
      >
        <div className="flex items-start justify-between gap-6 border-b border-line/80 px-6 py-5">
          <div>
            <h2 id={titleId} className="display text-2xl text-ink-950">
              {title}
            </h2>
            {description ? <p className="mt-1 max-w-md text-[12.5px] leading-5 text-ink-500">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring -mr-1 -mt-1 rounded-lg p-1.5 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700"
            aria-label="Close"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer ? <div className="flex flex-wrap justify-end gap-2 border-t border-line/80 bg-ink-50/50 px-6 py-4">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: 'md' | 'lg';
}) {
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[80] flex justify-end" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" aria-label="Close panel" className="absolute inset-0 bg-ink-950/45 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={cn(
          'relative flex h-full w-full animate-slide-in flex-col border-l border-line bg-paper shadow-lift',
          width === 'lg' ? 'max-w-2xl' : 'max-w-xl',
        )}
      >
        <div className="flex items-start justify-between gap-6 border-b border-line bg-surface px-6 py-5">
          <div>
            <h2 id={titleId} className="display text-2xl text-ink-950">
              {title}
            </h2>
            {description ? <p className="mt-1 text-[12.5px] leading-5 text-ink-500">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring -mr-1 rounded-lg p-1.5 text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700"
            aria-label="Close"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto px-6 py-5">{children}</div>
        {footer ? <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-surface px-6 py-4">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('h-5 w-5 animate-spin text-ink-400', className)} aria-label="Loading" />;
}

export function PageLoader({ label = 'Loading your workspace…' }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
      <span className="relative flex h-10 w-10 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-accent/10" />
        <span className="h-2.5 w-2.5 rounded-full bg-accent" />
      </span>
      <p className="text-[12.5px] text-ink-500">{label}</p>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl border border-line bg-ink-50 text-ink-400">{icon}</span>
      <h3 className="display text-xl text-ink-900">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[12.5px] leading-6 text-ink-500">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = 'accent',
  className,
}: {
  value: number;
  tone?: 'accent' | 'sage' | 'sky' | 'gold' | 'ink';
  className?: string;
}) {
  const colors = {
    accent: 'bg-accent',
    sage: 'bg-sage',
    sky: 'bg-sky',
    gold: 'bg-gold',
    ink: 'bg-ink-700',
  };
  return (
    <div className={cn('h-1.5 overflow-hidden rounded-full bg-ink-100', className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-500', colors[tone])}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  className,
}: {
  options: { value: T; label: string; icon?: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <div className={cn('inline-flex items-center rounded-lg border border-line bg-ink-50/60 p-0.5', className)} role="group">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'focus-ring inline-flex items-center gap-1.5 rounded-md font-medium transition-colors',
            size === 'sm' ? 'h-7 px-2.5 text-[11px]' : 'h-8 px-3 text-[12px]',
            value === option.value ? 'bg-surface text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-800',
          )}
          aria-pressed={value === option.value}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function ToastViewport() {
  const { toasts, dismissToast } = useApp();
  return createPortal(
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'pointer-events-auto flex animate-fade-up items-start gap-3 rounded-xl border bg-ink-950 p-3.5 text-ink-100 shadow-lift',
            toast.tone === 'error' ? 'border-accent/40' : toast.tone === 'success' ? 'border-sage/40' : 'border-ink-700',
          )}
          role="status"
        >
          <span
            className={cn(
              'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full',
              toast.tone === 'error' ? 'bg-accent/20 text-accent' : toast.tone === 'success' ? 'bg-sage/25 text-[#9ed3b7]' : 'bg-ink-700 text-ink-200',
            )}
          >
            {toast.tone === 'error' ? <AlertCircle className="h-3.5 w-3.5" /> : toast.tone === 'success' ? <Check className="h-3.5 w-3.5" /> : <Info className="h-3.5 w-3.5" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-medium leading-5">{toast.title}</p>
            {toast.message ? <p className="mt-0.5 text-[11.5px] leading-5 text-ink-300">{toast.message}</p> : null}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="rounded p-0.5 text-ink-400 transition-colors hover:text-ink-100"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
      <div>
        {eyebrow ? <p className="label-eyebrow mb-2">{eyebrow}</p> : null}
        <h1 className="display text-[clamp(1.85rem,3vw,2.75rem)] leading-[1.05] text-ink-950">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-[13.5px] leading-6 text-ink-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
