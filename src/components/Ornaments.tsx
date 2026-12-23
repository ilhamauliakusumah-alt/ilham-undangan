import type { CSSProperties } from 'react';
import { useRevealOnce } from './Reveal';

function delayVar(ms: number): CSSProperties {
  return { '--delay': `${ms}ms` } as CSSProperties;
}

interface DiamondDividerProps {
  mode?: 'mount' | 'scroll';
  delayMs?: number;
  widthClass?: string;
  className?: string;
}

export function DiamondDivider({
  mode = 'scroll',
  delayMs = 120,
  widthClass = 'w-28',
  className = '',
}: DiamondDividerProps) {
  const { ref, visible } = useRevealOnce<HTMLDivElement>(mode === 'mount');
  const stateClass =
    mode === 'mount'
      ? 'ornament-mount'
      : `ornament-scroll ${visible ? 'is-visible' : ''}`;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`flex items-center justify-center gap-3 ${widthClass} ${stateClass} ${className}`.trim()}
    >
      <span
        className={`h-px flex-1 bg-[var(--color-hairline)] origin-right ${
          mode === 'mount' ? 'mount-line' : `draw-line ${visible ? 'is-visible' : ''}`
        }`}
        style={delayVar(delayMs)}
      />
      <span
        className="ornament-diamond w-1.5 h-1.5 border border-[var(--color-sage)]/55 shrink-0"
        style={delayVar(delayMs + 140)}
      />
      <span
        className={`h-px flex-1 bg-[var(--color-hairline)] origin-left ${
          mode === 'mount' ? 'mount-line' : `draw-line ${visible ? 'is-visible' : ''}`
        }`}
        style={delayVar(delayMs)}
      />
    </div>
  );
}

interface CornerBracketsProps {
  mode?: 'mount' | 'scroll';
  delayMs?: number;
  className?: string;
}

export function CornerBrackets({
  mode = 'mount',
  delayMs = 140,
  className = '',
}: CornerBracketsProps) {
  const { ref, visible } = useRevealOnce<HTMLDivElement>(mode === 'mount');
  const stateClass =
    mode === 'mount'
      ? 'ornament-mount'
      : `ornament-scroll ${visible ? 'is-visible' : ''}`;

  const corners = [
    { pos: 'top-2 left-2', rotate: '' },
    { pos: 'top-2 right-2', rotate: 'scale-x-[-1]' },
    { pos: 'bottom-2 left-2', rotate: 'scale-y-[-1]' },
    { pos: 'bottom-2 right-2', rotate: 'scale-[-1]' },
  ];

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none ${stateClass} ${className}`.trim()}
    >
      {corners.map((corner, index) => (
        <svg
          key={corner.pos}
          viewBox="0 0 28 28"
          fill="none"
          className={`absolute ${corner.pos} w-5 h-5 sm:w-6 sm:h-6 text-[var(--color-sage)]/40 ${corner.rotate}`}
        >
          <path
            d="M1 27V4.5C1 2.567 2.567 1 4.5 1H27"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeLinecap="round"
            pathLength={1}
            className="ornament-path"
            style={delayVar(delayMs + index * 70)}
          />
          <circle
            cx="5.5"
            cy="5.5"
            r="1.1"
            fill="currentColor"
            className="ornament-path"
            style={delayVar(delayMs + 340 + index * 50)}
          />
        </svg>
      ))}
    </div>
  );
}

interface BotanicalSprigProps {
  mode?: 'mount' | 'scroll';
  variant?: 'tall' | 'branch';
  flip?: boolean;
  delayMs?: number;
  swayDelayMs?: number;
  className?: string;
}

export function BotanicalSprig({
  mode = 'scroll',
  variant = 'tall',
  flip = false,
  delayMs = 180,
  swayDelayMs = 0,
  className = '',
}: BotanicalSprigProps) {
  const { ref, visible } = useRevealOnce<HTMLDivElement>(mode === 'mount');
  const stateClass =
    mode === 'mount'
      ? 'ornament-mount'
      : `ornament-scroll ${visible ? 'is-visible' : ''}`;
  const swayClass = flip ? 'ornament-sway-alt' : 'ornament-sway';

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none select-none ${stateClass} ${className}`.trim()}
    >
      <div
        className={swayClass}
        style={{ '--sway-delay': `${swayDelayMs}ms` } as CSSProperties}
      >
        {variant === 'tall' ? (
          <svg
            viewBox="0 0 88 180"
            fill="none"
            className={`w-full h-full text-[var(--color-sage)]/32 ${flip ? 'scale-x-[-1]' : ''}`}
          >
            {/* Central curved stem */}
            <path
              d="M44 176C42 140 46 98 38 56C35 40 31 24 27 10"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
              pathLength={1}
              className="ornament-path"
              style={delayVar(delayMs)}
            />
            {/* Top leaf */}
            <path
              d="M27 10C18 16 14 27 21 36C29 31 32 21 27 10Z"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              className="ornament-path"
              style={delayVar(delayMs + 160)}
            />
            {/* Right upper leaf */}
            <path
              d="M36 46C50 38 64 42 66 53C54 57 42 54 36 46Z"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              className="ornament-path"
              style={delayVar(delayMs + 240)}
            />
            {/* Left mid leaf */}
            <path
              d="M40 72C24 64 10 70 10 82C22 86 35 81 40 72Z"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              className="ornament-path"
              style={delayVar(delayMs + 310)}
            />
            {/* Right mid leaf */}
            <path
              d="M43 96C58 87 74 92 75 104C62 109 49 105 43 96Z"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              className="ornament-path"
              style={delayVar(delayMs + 380)}
            />
            {/* Left lower leaf */}
            <path
              d="M43 122C28 116 16 122 17 134C28 137 38 131 43 122Z"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              className="ornament-path"
              style={delayVar(delayMs + 440)}
            />
            {/* Tiny buds */}
            <path
              d="M39 58C45 56 49 52 51 47"
              stroke="currentColor"
              strokeWidth="0.8"
              strokeLinecap="round"
              pathLength={1}
              className="ornament-path"
              style={delayVar(delayMs + 480)}
            />
            <path
              d="M43 144C51 138 59 138 64 143"
              stroke="currentColor"
              strokeWidth="0.8"
              strokeLinecap="round"
              pathLength={1}
              className="ornament-path"
              style={delayVar(delayMs + 520)}
            />
            <circle
              cx="65.5"
              cy="144"
              r="1.8"
              stroke="currentColor"
              strokeWidth="0.85"
              pathLength={1}
              className="ornament-path"
              style={delayVar(delayMs + 600)}
            />
          </svg>
        ) : (
          <svg
            viewBox="0 0 120 36"
            fill="none"
            className={`w-full h-full text-[var(--color-sage)]/35 ${flip ? 'scale-x-[-1]' : ''}`}
          >
            <path
              d="M4 22C34 12 72 12 116 20"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeLinecap="round"
              pathLength={1}
              className="ornament-path"
              style={delayVar(delayMs)}
            />
            <path
              d="M30 16C26 8 18 6 14 11C19 16 25 18 30 16Z"
              stroke="currentColor"
              strokeWidth="0.85"
              strokeLinejoin="round"
              pathLength={1}
              className="ornament-path"
              style={delayVar(delayMs + 160)}
            />
            <path
              d="M54 14C56 5 64 3 70 8C64 13 59 15 54 14Z"
              stroke="currentColor"
              strokeWidth="0.85"
              strokeLinejoin="round"
              pathLength={1}
              className="ornament-path"
              style={delayVar(delayMs + 240)}
            />
            <path
              d="M78 15C84 22 92 24 96 19C90 14 84 13 78 15Z"
              stroke="currentColor"
              strokeWidth="0.85"
              strokeLinejoin="round"
              pathLength={1}
              className="ornament-path"
              style={delayVar(delayMs + 320)}
            />
            <circle
              cx="42"
              cy="22.5"
              r="1.4"
              fill="currentColor"
              className="ornament-path"
              style={delayVar(delayMs + 420)}
            />
          </svg>
        )}
      </div>
    </div>
  );
}
