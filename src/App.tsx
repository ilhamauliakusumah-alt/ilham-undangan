import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Share2 } from 'lucide-react';
import {
  DEFAULT_EVENT_SCHEDULE,
  WEDDING_DATA,
  type EventScheduleSettings,
} from './data/wedding';
import {
  calculateCountdown,
  formatIndonesianFullDate,
  formatIndonesianShortDateLabel,
  padTwoDigits,
  parseGuestNameFromSearch,
  resolveEventWithSchedule,
  shouldAutoOpenFromSearch,
} from './utils/invitation';
import { subscribeEventSchedule } from './lib/weddingStore';
import { CoverScreen } from './components/CoverScreen';
import { EventSchedule } from './components/EventSchedule';
import { GiftSection } from './components/GiftSection';
import { RsvpSection } from './components/RsvpSection';
import { ShareDialog } from './components/ShareDialog';
import { AdminPanel } from './components/AdminPanel';
import { DrawLine, Reveal, RevealHeading } from './components/Reveal';
import { ScrollTitleButton } from './components/ScrollTitleButton';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { MusicToggle } from './components/MusicToggle';
import { BotanicalSprig, DiamondDivider } from './components/Ornaments';
import { shouldOpenAdminFromSearch } from './utils/admin';

export default function App() {
  const initialSearch = typeof window !== 'undefined' ? window.location.search : '';
  const guestName = useMemo(() => parseGuestNameFromSearch(initialSearch), [initialSearch]);
  const [showAdmin, setShowAdmin] = useState(() => shouldOpenAdminFromSearch(initialSearch));
  const [isOpened, setIsOpened] = useState(() => shouldAutoOpenFromSearch(initialSearch));
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [shareOpen, setShareOpen] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [showMuteHint, setShowMuteHint] = useState(false);
  const [eventSchedule, setEventSchedule] = useState<EventScheduleSettings>(
    DEFAULT_EVENT_SCHEDULE,
  );
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasShownMuteHintRef = useRef(false);
  const userMutedRef = useRef(false);
  const muteHintTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeEventSchedule(
      (nextSchedule) => {
        setEventSchedule(nextSchedule);
      },
      () => {
        setEventSchedule(DEFAULT_EVENT_SCHEDULE);
      },
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    const handlePlay = () => setIsMusicPlaying(true);
    const handlePause = () => setIsMusicPlaying(false);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handlePause);
    return () => {
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handlePause);
    };
  }, []);

  const dismissMuteHint = useCallback(() => {
    setShowMuteHint(false);
    if (muteHintTimerRef.current !== null) {
      window.clearTimeout(muteHintTimerRef.current);
      muteHintTimerRef.current = null;
    }
  }, []);

  const showMuteHintOnce = useCallback(() => {
    if (hasShownMuteHintRef.current) {
      return;
    }
    hasShownMuteHintRef.current = true;
    setShowMuteHint(true);
    if (muteHintTimerRef.current !== null) {
      window.clearTimeout(muteHintTimerRef.current);
    }
    muteHintTimerRef.current = window.setTimeout(() => {
      setShowMuteHint(false);
      muteHintTimerRef.current = null;
    }, 6500);
  }, []);

  useEffect(() => {
    return () => {
      if (muteHintTimerRef.current !== null) {
        window.clearTimeout(muteHintTimerRef.current);
      }
    };
  }, []);

  const playMusic = useCallback(
    (options?: { showHintOnSuccess?: boolean }) => {
      const audio = audioRef.current;
      if (!audio) {
        return;
      }
      const shouldShowHint = options?.showHintOnSuccess === true;
      if (shouldShowHint && !audio.paused) {
        showMuteHintOnce();
        return;
      }
      const playPromise = audio.play();
      if (shouldShowHint) {
        showMuteHintOnce();
      }
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setIsMusicPlaying(false);
          if (shouldShowHint) {
            hasShownMuteHintRef.current = false;
            dismissMuteHint();
          }
        });
      }
    },
    [showMuteHintOnce, dismissMuteHint],
  );

  const pauseMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    audio.pause();
  }, []);

  const toggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    dismissMuteHint();
    if (audio.paused) {
      userMutedRef.current = false;
      playMusic();
    } else {
      userMutedRef.current = true;
      pauseMusic();
    }
  }, [playMusic, pauseMusic, dismissMuteHint]);

  const handleMuteFromHint = useCallback(() => {
    userMutedRef.current = true;
    dismissMuteHint();
    pauseMusic();
  }, [dismissMuteHint, pauseMusic]);

  const handleFirstInvitationInteraction = useCallback(() => {
    if (showAdmin || userMutedRef.current) {
      return;
    }
    playMusic({ showHintOnSuccess: true });
  }, [showAdmin, playMusic]);

  useEffect(() => {
    if (showAdmin) {
      dismissMuteHint();
      pauseMusic();
      return;
    }
    if (!userMutedRef.current) {
      playMusic();
    }
  }, [showAdmin, pauseMusic, dismissMuteHint, playMusic]);

  const activeEvents = useMemo(
    () =>
      WEDDING_DATA.events.map((event, index) =>
        index === 0 ? resolveEventWithSchedule(event, eventSchedule) : event,
      ),
    [eventSchedule],
  );

  const activeDateFull = useMemo(
    () => formatIndonesianFullDate(eventSchedule.eventDate) || WEDDING_DATA.dateFull,
    [eventSchedule.eventDate],
  );

  const activeDateShort = useMemo(
    () => formatIndonesianShortDateLabel(eventSchedule.eventDate) || WEDDING_DATA.dateShort,
    [eventSchedule.eventDate],
  );

  const countdown = useMemo(
    () => calculateCountdown(activeEvents[0]?.startIso ?? WEDDING_DATA.targetDateIso, nowMs),
    [activeEvents, nowMs],
  );

  const handleOpenInvitation = () => {
    setIsOpened(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenAdmin = () => {
    setShowAdmin(true);
    const url = new URL(window.location.href);
    url.searchParams.set('admin', '1');
    window.history.replaceState({}, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleCloseAdmin = () => {
    setShowAdmin(false);
    const url = new URL(window.location.href);
    url.searchParams.delete('admin');
    window.history.replaceState({}, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <>
      <audio
        ref={audioRef}
        src={WEDDING_DATA.music.src}
        loop
        preload="metadata"
        aria-hidden="true"
      />
      {showAdmin ? (
        <AdminPanel onBackToInvitation={handleCloseAdmin} schedule={eventSchedule} />
      ) : !isOpened ? (
        <CoverScreen
          guestName={guestName}
          dateFull={activeDateFull}
          onOpen={handleOpenInvitation}
          onOpenStart={handleFirstInvitationInteraction}
          onFirstInteract={handleFirstInvitationInteraction}
        />
      ) : (
        <div className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink)]">
          <header className="sticky top-0 z-30 h-14 bg-[var(--color-canvas)]/95 backdrop-blur-sm border-b border-[var(--color-hairline)]">
        <div className="max-w-5xl mx-auto h-full px-6 sm:px-10 flex items-center justify-between gap-8">
          <a
            href="#beranda"
            className="font-serif text-xl font-medium tracking-tight text-[var(--color-ink)] whitespace-nowrap shrink-0"
          >
            {WEDDING_DATA.coupleTitle}
          </a>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-xs font-medium text-[var(--color-ink-muted)]"
          >
            <a
              href="#mempelai"
              className="nav-link-underline hover:text-[var(--color-ink)] transition-colors whitespace-nowrap shrink-0"
            >
              Mempelai
            </a>
            <a
              href="#acara"
              className="nav-link-underline hover:text-[var(--color-ink)] transition-colors whitespace-nowrap shrink-0"
            >
              Acara
            </a>
            <a
              href="#ucapan"
              className="nav-link-underline hover:text-[var(--color-ink)] transition-colors whitespace-nowrap shrink-0"
            >
              Ucapan
            </a>
          </nav>

          <a
            href="#ucapan"
            className="bg-[var(--color-sage)] hover:bg-[var(--color-sage-hover)] text-white px-4 py-2 text-xs font-medium rounded-sm transition-all duration-200 active:scale-[0.97] whitespace-nowrap shrink-0"
          >
            Konfirmasi Hadir
          </a>
        </div>
        <ScrollProgressBar />
      </header>

      <main id="beranda">
        <section className="relative overflow-hidden max-w-5xl mx-auto px-6 sm:px-10 pt-16 pb-16 lg:pt-24 lg:pb-20">
          <BotanicalSprig
            mode="mount"
            variant="tall"
            delayMs={260}
            swayDelayMs={0}
            className="hidden md:block absolute left-3 lg:left-6 top-16 lg:top-24 w-20 lg:w-24 h-40 lg:h-48"
          />
          <BotanicalSprig
            mode="mount"
            variant="tall"
            flip
            delayMs={320}
            swayDelayMs={1400}
            className="hidden md:block absolute right-3 lg:right-6 top-16 lg:top-24 w-20 lg:w-24 h-40 lg:h-48"
          />
          <div className="relative z-10 max-w-2xl mx-auto text-center">
            <p
              className="text-xs text-[var(--color-ink-subtle)] tracking-wide mb-5 mount-lift"
              style={{ '--delay': '40ms' } as CSSProperties}
            >
              {activeDateFull} · {WEDDING_DATA.cityLabel}
            </p>
            <h1 className="font-serif text-[clamp(2.85rem,5.8vw,4.75rem)] leading-[1.06] font-normal tracking-[-0.02em] text-[var(--color-ink)] overflow-hidden pb-[0.08em] -mb-[0.08em]">
              <span
                className="mount-mask-inner sm:whitespace-nowrap"
                style={{ '--delay': '120ms' } as CSSProperties}
              >
                Ilham{' '}
                <span className="italic text-[var(--color-sage)] mx-1.5 font-normal">&amp;</span>{' '}
                Nazwa
              </span>
            </h1>
            <p
              className="mt-7 text-sm sm:text-[15px] leading-[1.8] text-[var(--color-ink-muted)] max-w-lg mx-auto mount-lift"
              style={{ '--delay': '240ms' } as CSSProperties}
            >
              {WEDDING_DATA.greeting}
            </p>

            <DiamondDivider mode="mount" delayMs={320} widthClass="w-32 mx-auto my-9" />

            <blockquote
              className="font-serif italic text-lg sm:text-xl leading-relaxed text-[var(--color-ink)] max-w-xl mx-auto mount-lift"
              style={{ '--delay': '380ms' } as CSSProperties}
            >
              “{WEDDING_DATA.quote.text}”
            </blockquote>
            <p
              className="mt-3 text-xs text-[var(--color-ink-subtle)] mount-lift"
              style={{ '--delay': '440ms' } as CSSProperties}
            >
              {WEDDING_DATA.quote.source}
            </p>

            <div
              className="mt-9 flex flex-wrap items-center justify-center gap-6 mount-lift"
              style={{ '--delay': '500ms' } as CSSProperties}
            >
              <a
                href="#acara"
                className="bg-[var(--color-ink)] hover:bg-[var(--color-sage)] text-white px-6 py-2.5 text-sm font-medium rounded-sm transition-all duration-200 active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                Lihat Jadwal
              </a>
              <button
                type="button"
                onClick={() => setIsOpened(false)}
                className="text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer underline underline-offset-4 decoration-[var(--color-hairline)] hover:decoration-[var(--color-ink)] whitespace-nowrap shrink-0"
              >
                Kembali ke Sampul
              </button>
            </div>
          </div>

          <div
            aria-label="Hitung mundur menuju hari pernikahan"
            className="mt-14 pt-8 pb-8 relative grid grid-cols-2 sm:grid-cols-4 gap-6 text-center mount-lift"
            style={{ '--delay': '560ms' } as CSSProperties}
          >
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-px bg-[var(--color-hairline)] mount-line"
              style={{ '--delay': '580ms' } as CSSProperties}
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-px bg-[var(--color-hairline)] mount-line"
              style={{ '--delay': '640ms' } as CSSProperties}
            />
            {countdown.isPast ? (
              <div className="col-span-2 sm:col-span-4 py-2">
                <p className="font-serif text-2xl text-[var(--color-ink)]">
                  Alhamdulillah, acara pernikahan telah dilaksanakan.
                </p>
              </div>
            ) : (
              <>
                <div>
                  <p className="font-sans text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--color-ink)] tabular-nums">
                    {padTwoDigits(countdown.days)}
                  </p>
                  <p className="mt-1.5 text-xs text-[var(--color-ink-subtle)]">Hari</p>
                </div>
                <div>
                  <p className="font-sans text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--color-ink)] tabular-nums">
                    {padTwoDigits(countdown.hours)}
                  </p>
                  <p className="mt-1.5 text-xs text-[var(--color-ink-subtle)]">Jam</p>
                </div>
                <div>
                  <p className="font-sans text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--color-ink)] tabular-nums">
                    {padTwoDigits(countdown.minutes)}
                  </p>
                  <p className="mt-1.5 text-xs text-[var(--color-ink-subtle)]">Menit</p>
                </div>
                <div>
                  <p className="font-sans text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[var(--color-ink)] tabular-nums">
                    {padTwoDigits(countdown.seconds)}
                  </p>
                  <p className="mt-1.5 text-xs text-[var(--color-ink-subtle)]">Detik</p>
                </div>
              </>
            )}
          </div>

          <div
            className="mt-10 flex justify-center mount-lift"
            style={{ '--delay': '680ms' } as React.CSSProperties}
          >
            <ScrollTitleButton targetId="mempelai" label="Kedua Mempelai" floatCue />
          </div>
        </section>

        <section
          id="mempelai"
          aria-labelledby="mempelai-heading"
          className="py-20 lg:py-28 border-t border-[var(--color-hairline)] scroll-mt-16"
        >
          <div className="max-w-5xl mx-auto px-6 sm:px-10">
            <div className="mb-14 flex items-end justify-between gap-6">
              <div>
                <Reveal>
                  <p className="text-xs text-[var(--color-ink-subtle)] tracking-wide mb-2">
                    Assalamu’alaikum Warahmatullahi Wabarakatuh
                  </p>
                </Reveal>
                <RevealHeading
                  as="h2"
                  id="mempelai-heading"
                  delayMs={90}
                  className="font-serif text-[clamp(2rem,3.4vw,2.75rem)] leading-[1.15] font-normal text-[var(--color-ink)]"
                >
                  Kedua Mempelai
                </RevealHeading>
              </div>
              <BotanicalSprig
                mode="scroll"
                variant="branch"
                delayMs={220}
                swayDelayMs={500}
                className="hidden sm:block w-28 h-9 shrink-0 mb-1"
              />
            </div>

            <DrawLine origin="left" delayMs={120} />
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--color-hairline)]">
              {[WEDDING_DATA.groom, WEDDING_DATA.bride].map((person, index) => (
                <Reveal
                  key={person.fullName}
                  delayMs={140 + index * 140}
                  className={`py-12 ${index === 0 ? 'md:pr-12' : 'md:pl-12'} flex flex-col`}
                >
                  <article className="flex flex-col">
                    <p className="text-xs text-[var(--color-sage)] font-medium mb-3">
                      {person.roleLabel}
                    </p>
                    <RevealHeading
                      as="h3"
                      delayMs={220 + index * 140}
                      className="font-serif text-[clamp(2rem,3vw,2.6rem)] leading-[1.15] font-normal text-[var(--color-ink)]"
                    >
                      {person.fullName}
                    </RevealHeading>
                    <p className="mt-4 text-sm text-[var(--color-ink-muted)] leading-relaxed">
                      {person.childOrder}{' '}
                      <span className="text-[var(--color-ink)]">{person.parentsLabel}</span>
                    </p>
                  </article>
                </Reveal>
              ))}
            </div>
            <DrawLine origin="left" delayMs={260} />

            <Reveal delayMs={280} className="mt-10 flex justify-end">
              <ScrollTitleButton targetId="acara" label="Waktu & Tempat" />
            </Reveal>
          </div>
        </section>

        <EventSchedule events={activeEvents} />

        <GiftSection />

        <RsvpSection defaultGuestName={guestName} />
      </main>

      <footer className="border-t border-[var(--color-hairline)] bg-[var(--color-surface)] py-16">
        <div className="max-w-5xl mx-auto px-6 sm:px-10 flex flex-col md:flex-row items-start md:items-end justify-between gap-10">
          <div className="max-w-md">
            <BotanicalSprig
              mode="scroll"
              variant="branch"
              delayMs={120}
              swayDelayMs={800}
              className="w-24 h-7 mb-4"
            />
            <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.
            </p>
            <p className="mt-5 font-serif text-2xl sm:text-3xl font-normal text-[var(--color-ink)]">
              {WEDDING_DATA.fullCoupleNames}
            </p>
            <p className="mt-2 text-xs text-[var(--color-ink-subtle)] tabular-nums">
              {activeDateShort} · {WEDDING_DATA.cityLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[var(--color-ink-muted)]">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 font-medium text-[var(--color-ink)] hover:text-[var(--color-sage)] transition-colors cursor-pointer whitespace-nowrap shrink-0 underline underline-offset-4 decoration-[var(--color-hairline)] hover:decoration-[var(--color-sage)]"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bagikan Undangan</span>
            </button>
            <button
              type="button"
              onClick={handleOpenAdmin}
              className="hover:text-[var(--color-ink)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Panel Admin
            </button>
            <a
              href="#beranda"
              className="hover:text-[var(--color-ink)] transition-colors whitespace-nowrap shrink-0"
            >
              Ke Atas
            </a>
          </div>
        </div>
      </footer>

      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} />
        </div>
      )}
      {!showAdmin && (
        <MusicToggle
          isPlaying={isMusicPlaying}
          trackTitle={WEDDING_DATA.music.title}
          showMuteHint={showMuteHint}
          onToggle={toggleMusic}
          onMuteFromHint={handleMuteFromHint}
        />
      )}
    </>
  );
}
