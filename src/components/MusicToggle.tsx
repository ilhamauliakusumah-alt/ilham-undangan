import { VolumeX } from 'lucide-react';

interface MusicToggleProps {
  isPlaying: boolean;
  trackTitle: string;
  showMuteHint?: boolean;
  onToggle: () => void;
  onMuteFromHint?: () => void;
}

export function MusicToggle({
  isPlaying,
  trackTitle,
  showMuteHint = false,
  onToggle,
  onMuteFromHint,
}: MusicToggleProps) {
  const actionLabel = isPlaying ? 'Jeda musik latar' : 'Putar musik latar';

  return (
    <div className="fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-40 flex flex-col items-end gap-2.5 pointer-events-none">
      {showMuteHint && (
        <div role="status" aria-live="polite" className="relative pointer-events-auto bubble-pop-in">
          <button
            type="button"
            onClick={onMuteFromHint ?? onToggle}
            data-testid="music-mute-bubble"
            className="relative inline-flex items-center gap-2 rounded-md border border-[var(--color-sage)]/30 bg-[var(--color-surface)] px-3.5 py-2 text-xs font-medium text-[var(--color-ink)] shadow-[0_6px_22px_rgba(24,24,27,0.09)] transition-colors hover:border-[var(--color-sage)] hover:bg-[var(--color-sage-soft)] cursor-pointer whitespace-nowrap"
          >
            <VolumeX className="w-3.5 h-3.5 text-[var(--color-sage)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Matikan lagu</span>
            <span
              aria-hidden="true"
              className="absolute -bottom-[5px] right-[16px] h-2.5 w-2.5 rotate-45 border-r border-b border-[var(--color-sage)]/30 bg-[var(--color-surface)] transition-colors"
            />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onToggle}
        aria-label={`${actionLabel} — ${trackTitle}`}
        aria-pressed={isPlaying}
        title={actionLabel}
        data-testid="music-toggle"
        className={`pointer-events-auto h-11 w-11 rounded-full bg-[var(--color-surface)]/95 backdrop-blur-sm border flex items-center justify-center shadow-[0_2px_12px_rgba(24,24,27,0.06)] transition-all duration-200 active:scale-[0.95] cursor-pointer mount-pop-out ${
          isPlaying
            ? 'border-[var(--color-sage)] text-[var(--color-sage)] hover:bg-[var(--color-sage-soft)]'
            : 'border-[var(--color-hairline)] text-[var(--color-ink-muted)] hover:border-[var(--color-sage)] hover:text-[var(--color-ink)]'
        }`}
      >
        {isPlaying ? (
          <span className="inline-flex items-end gap-[3px] h-3.5" aria-hidden="true">
            <span className="music-bar w-[2px] h-full rounded-full bg-current" />
            <span className="music-bar w-[2px] h-full rounded-full bg-current" />
            <span className="music-bar w-[2px] h-full rounded-full bg-current" />
          </span>
        ) : (
          <VolumeX className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
