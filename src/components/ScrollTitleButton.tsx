import { ArrowDown, ArrowUp } from 'lucide-react';

interface ScrollTitleButtonProps {
  targetId: string;
  label: string;
  direction?: 'down' | 'up';
  floatCue?: boolean;
  className?: string;
}

export function ScrollTitleButton({
  targetId,
  label,
  direction = 'down',
  floatCue = false,
  className = '',
}: ScrollTitleButtonProps) {
  const handleClick = () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
    if (targetId === 'beranda') {
      window.scrollTo({ top: 0, behavior });
      return;
    }
    const target = document.getElementById(targetId);
    if (!target) {
      return;
    }
    target.scrollIntoView({
      behavior,
      block: 'start',
    });
  };

  const Icon = direction === 'up' ? ArrowUp : ArrowDown;

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={direction === 'up' ? 'Gulir kembali ke atas' : `Gulir ke bagian ${label}`}
      className={`group inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-subtle)] hover:text-[var(--color-sage)] border-b border-[var(--color-hairline)] hover:border-[var(--color-sage)] pb-1 transition-all duration-200 active:scale-[0.97] cursor-pointer whitespace-nowrap shrink-0 ${className}`.trim()}
    >
      <span>{label}</span>
      <Icon
        className={`w-3.5 h-3.5 transition-transform duration-200 ${
          floatCue
            ? 'float-cue'
            : direction === 'up'
              ? 'group-hover:-translate-y-0.5'
              : 'group-hover:translate-y-0.5'
        }`}
        aria-hidden="true"
      />
    </button>
  );
}
