import { cn } from './ui';

export function LogoMark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span
      className={cn(
        'relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-[10px]',
        inverted ? 'bg-paper text-ink-950' : 'bg-ink-950 text-paper',
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none">
        <path
          d="M6.5 9.5 10 22l4-8.5 4 8.5L21.5 9.5"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="25" cy="8.5" r="2.2" fill="#E94E2B" />
      </svg>
    </span>
  );
}

export function Wordmark({
  className,
  inverted = false,
  tagline = false,
}: {
  className?: string;
  inverted?: boolean;
  tagline?: boolean;
}) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <LogoMark inverted={inverted} />
      <span className="leading-none">
        <span className={cn('display block text-[22px] tracking-[-0.025em]', inverted ? 'text-paper' : 'text-ink-950')}>
          warmstart<span className="text-accent">.</span>
        </span>
        {tagline ? (
          <span className={cn('mt-1 block text-[9px] font-medium uppercase tracking-[0.18em]', inverted ? 'text-ink-400' : 'text-ink-400')}>
            Cold emails, warm context
          </span>
        ) : null}
      </span>
    </span>
  );
}
