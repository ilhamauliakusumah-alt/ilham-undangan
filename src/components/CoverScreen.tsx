import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { WEDDING_DATA } from '../data/wedding';
import { BotanicalSprig, CornerBrackets, DiamondDivider } from './Ornaments';

interface CoverScreenProps {
  guestName: string;
  dateFull?: string;
  onOpen: () => void;
  onOpenStart?: () => void;
  onFirstInteract?: () => void;
}

function delay(ms: number): CSSProperties {
  return { '--delay': `${ms}ms` } as CSSProperties;
}

export function CoverScreen({
  guestName,
  dateFull = WEDDING_DATA.dateFull,
  onOpen,
  onOpenStart,
  onFirstInteract,
}: CoverScreenProps) {
  const [isLeaving, setIsLeaving] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCoverClick = (event: MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a')) {
      return;
    }
    onFirstInteract?.();
  };

  const handleOpenClick = () => {
    if (isLeaving) {
      return;
    }
    onOpenStart?.();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onOpen();
      return;
    }
    setIsLeaving(true);
    timerRef.current = window.setTimeout(() => {
      onOpen();
    }, 520);
  };

  return (
    <main
      onClick={handleCoverClick}
      className={`relative overflow-hidden min-h-screen w-full bg-[var(--color-canvas)] flex flex-col items-center justify-between px-6 py-10 sm:py-14 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isLeaving ? 'opacity-0 -translate-y-6 scale-[0.985]' : 'opacity-100 translate-y-0 scale-100'
      }`}
      data-testid="cover-screen"
    >
      <div
        className="relative z-10 text-xs text-[var(--color-ink-subtle)] tracking-wide mount-pop-out"
        style={delay(60)}
      >
        <span>Intimate Wedding</span>
      </div>

      <section className="relative z-10 w-full max-w-2xl text-center py-12 sm:py-16 px-6 sm:px-12 cover-emerge">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-[var(--color-hairline)] mount-line"
          style={delay(120)}
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-px bg-[var(--color-hairline)] mount-line"
          style={delay(200)}
        />
        <CornerBrackets mode="mount" delayMs={180} />

        <p
          className="font-serif italic text-lg text-[var(--color-sage)] tracking-wide mb-8 mount-pop-out"
          style={delay(160)}
        >
          {WEDDING_DATA.monogram}
        </p>

        <h1 className="font-serif text-[clamp(2.35rem,4.6vw,4rem)] leading-[1.12] font-normal tracking-[-0.02em] text-[var(--color-ink)]">
          <span className="block overflow-hidden pb-[0.06em] -mb-[0.06em]">
            <span className="mount-mask-inner sm:whitespace-nowrap" style={delay(240)}>
              Ilham Aulia Kusumah
            </span>
          </span>
          <span
            className="block italic text-[var(--color-sage)] my-2 font-normal text-[0.72em] mount-pop-out"
            style={delay(340)}
          >
            &amp;
          </span>
          <span className="block overflow-hidden pb-[0.06em] -mb-[0.06em]">
            <span className="mount-mask-inner sm:whitespace-nowrap" style={delay(400)}>
              Nazwa Putri Amelia
            </span>
          </span>
        </h1>

        <p
          className="mt-8 text-sm text-[var(--color-ink-muted)] tabular-nums mount-pop-out"
          style={delay(500)}
        >
          {dateFull}
          <span aria-hidden="true" className="mx-2.5 text-[var(--color-ink-subtle)]">
            ·
          </span>
          {WEDDING_DATA.venueShort}
        </p>

        <DiamondDivider mode="mount" delayMs={540} widthClass="w-32 mx-auto my-9" />

        <div className="mount-pop-out" style={delay(600)}>
          <p className="text-xs text-[var(--color-ink-subtle)] mb-1.5">
            Kepada Yth. Bapak/Ibu/Saudara/i
          </p>
          <p className="font-serif text-2xl sm:text-[1.75rem] text-[var(--color-ink)] font-medium">
            {guestName}
          </p>
        </div>

        <div className="mt-9 mount-pop-out" style={delay(680)}>
          <button
            type="button"
            onClick={handleOpenClick}
            disabled={isLeaving}
            className="group inline-flex items-center gap-2.5 bg-[var(--color-sage)] hover:bg-[var(--color-sage-hover)] text-white px-7 py-3.5 text-sm font-medium rounded-sm transition-all duration-200 active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Buka Undangan</span>
            <ArrowRight
              className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </button>
        </div>
      </section>

      <div className="relative z-10 flex flex-col items-center gap-3 pb-10 sm:pb-0">
        <BotanicalSprig
          mode="mount"
          variant="branch"
          delayMs={620}
          swayDelayMs={400}
          className="w-24 h-7"
        />
        <p
          className="text-xs text-[var(--color-ink-subtle)] text-center mount-pop-out max-w-xs sm:max-w-none"
          style={delay(740)}
        >
          Mohon maaf apabila terdapat kesalahan penulisan nama atau gelar.
        </p>
      </div>
    </main>
  );
}
