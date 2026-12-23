import { CalendarPlus, Download, MapPin } from 'lucide-react';
import { WEDDING_DATA, type WeddingEvent } from '../data/wedding';
import { buildGoogleCalendarUrl, buildGoogleMapsUrl, buildIcsContent } from '../utils/invitation';
import { DrawLine, Reveal, RevealHeading } from './Reveal';
import { ScrollTitleButton } from './ScrollTitleButton';
import { BotanicalSprig } from './Ornaments';

function downloadIcsFile(event: WeddingEvent) {
  const ics = buildIcsContent(event, WEDDING_DATA.coupleTitle);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${event.id}-ilham-nazwa.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

interface EventScheduleProps {
  events?: WeddingEvent[];
}

export function EventSchedule({ events = WEDDING_DATA.events }: EventScheduleProps) {
  const isSingle = events.length === 1;

  return (
    <section
      id="acara"
      aria-labelledby="acara-heading"
      className="py-20 lg:py-28 border-t border-[var(--color-hairline)] scroll-mt-16"
    >
      <div className="max-w-5xl mx-auto px-6 sm:px-10">
        <div className="mb-14">
          <Reveal>
            <p className="text-xs text-[var(--color-ink-subtle)] tracking-wide mb-2">
              Rangkaian Acara
            </p>
          </Reveal>
          <RevealHeading
            as="h2"
            id="acara-heading"
            delayMs={90}
            className="font-serif text-[clamp(2rem,3.4vw,2.75rem)] leading-[1.15] font-normal text-[var(--color-ink)]"
          >
            Waktu &amp; Tempat
          </RevealHeading>
          <Reveal delayMs={160}>
            <p className="mt-3 max-w-xl text-sm sm:text-[15px] leading-relaxed text-[var(--color-ink-muted)]">
              Merupakan kebahagiaan bagi kami apabila Anda berkenan hadir tepat waktu pada acara berikut.
            </p>
          </Reveal>
        </div>

        <div className={isSingle ? 'grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center' : ''}>
        <div className={isSingle ? 'lg:col-span-7 max-w-xl' : ''}>
          <DrawLine origin="left" delayMs={120} />
          <div
            className={`grid grid-cols-1 ${
              isSingle
                ? ''
                : 'md:grid-cols-2 divide-y md:divide-y-0 md:divide-x'
            } divide-[var(--color-hairline)]`}
          >
            {events.map((event, index) => {
              const googleCalendarUrl = buildGoogleCalendarUrl(event, WEDDING_DATA.coupleTitle);
              const mapsUrl = buildGoogleMapsUrl(`${event.venueName}, ${event.mapsQuery}`);
              return (
                <Reveal
                  key={event.id}
                  delayMs={150 + index * 120}
                  className={`py-10 ${
                    isSingle ? '' : index === 0 ? 'md:pr-12' : 'md:pl-12'
                  } flex flex-col justify-between`}
                >
                  <article className="flex flex-col justify-between">
                    <div>
                      <RevealHeading
                        as="h3"
                        delayMs={220 + index * 120}
                        className="font-serif text-3xl sm:text-[2.25rem] font-normal text-[var(--color-ink)] mb-7"
                      >
                        {event.title}
                      </RevealHeading>

                      <dl className="space-y-4 text-sm">
                        <div className="grid grid-cols-3 gap-4">
                          <dt className="text-[var(--color-ink-subtle)]">Tanggal</dt>
                          <dd className="col-span-2 text-[var(--color-ink)] font-medium tabular-nums">
                            {event.dateLabel}
                          </dd>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                          <dt className="text-[var(--color-ink-subtle)]">Waktu</dt>
                          <dd className="col-span-2 text-[var(--color-ink)] font-medium tabular-nums">
                            {event.timeLabel}
                          </dd>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                          <dt className="text-[var(--color-ink-subtle)]">Tempat</dt>
                          <dd className="col-span-2 text-[var(--color-ink)]">
                            <span className="block font-medium">{event.venueName}</span>
                            <span className="block text-[var(--color-ink-muted)] mt-1 leading-relaxed">
                              {event.address}, {event.city}
                            </span>
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-9 pt-6 border-t border-[var(--color-hairline)] flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-[var(--color-ink)] hover:text-[var(--color-sage)] transition-colors whitespace-nowrap shrink-0 underline underline-offset-4 decoration-[var(--color-hairline)] hover:decoration-[var(--color-sage)]"
                      >
                        <MapPin className="w-4 h-4" aria-hidden="true" />
                        <span>Petunjuk Arah</span>
                      </a>
                      <a
                        href={googleCalendarUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors whitespace-nowrap shrink-0"
                      >
                        <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                        <span>Google Calendar</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => downloadIcsFile(event)}
                        className="inline-flex items-center gap-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                        <span>Unduh .ics</span>
                      </button>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
          <DrawLine origin="left" delayMs={260} />
        </div>
        {isSingle && (
          <div className="hidden lg:flex lg:col-span-5 items-center justify-center relative">
            <BotanicalSprig
              mode="scroll"
              variant="tall"
              delayMs={240}
              swayDelayMs={900}
              className="w-28 h-56"
            />
          </div>
        )}
        </div>

        <Reveal delayMs={280} className="mt-10 flex justify-end">
          <ScrollTitleButton targetId="hadiah" label="Doa Restu & Hadiah" />
        </Reveal>
      </div>
    </section>
  );
}
