import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { MessageCircle } from 'lucide-react';
import {
  WEDDING_DATA,
  type AttendanceStatus,
  type WishEntry,
} from '../data/wedding';
import {
  buildWhatsappRsvpUrl,
  computeRsvpStats,
  filterWishes,
  formatIndonesianShortDate,
  validateRsvpInput,
  type RsvpValidationErrors,
  type WishFilter,
} from '../utils/invitation';
import { submitWish, subscribeWishes } from '../lib/weddingStore';
import { Reveal, RevealHeading } from './Reveal';
import { BotanicalSprig } from './Ornaments';

interface RsvpSectionProps {
  defaultGuestName: string;
}

export function RsvpSection({ defaultGuestName }: RsvpSectionProps) {
  const [wishes, setWishes] = useState<WishEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [name, setName] = useState(defaultGuestName === 'Tamu Undangan' ? '' : defaultGuestName);
  const [attendance, setAttendance] = useState<AttendanceStatus>('hadir');
  const [guestCount, setGuestCount] = useState<number>(1);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<RsvpValidationErrors>({});
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [filter, setFilter] = useState<WishFilter>('semua');

  useEffect(() => {
    setLoading(true);
    setLoadError(null);
    const unsubscribe = subscribeWishes(
      (entries) => {
        setWishes(entries);
        setLoading(false);
      },
      () => {
        setLoadError('Tidak dapat memuat daftar ucapan saat ini. Silakan coba lagi sebentar lagi.');
        setLoading(false);
      },
    );
    return unsubscribe;
  }, []);

  const stats = useMemo(() => computeRsvpStats(wishes), [wishes]);
  const visibleWishes = useMemo(() => filterWishes(wishes, filter), [wishes, filter]);

  const whatsappUrl = useMemo(
    () =>
      buildWhatsappRsvpUrl(WEDDING_DATA.whatsappNumber, WEDDING_DATA.coupleTitle, {
        name,
        attendance,
        guestCount: attendance === 'hadir' ? guestCount : 0,
        message,
      }),
    [attendance, guestCount, message, name],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateRsvpInput({
      name,
      attendance,
      guestCount: attendance === 'hadir' ? guestCount : 0,
      message,
    });
    setErrors(validationErrors);
    setSubmittedNotice(false);
    setSubmitError(null);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await submitWish({
        name: name.trim(),
        attendance,
        guestCount: attendance === 'hadir' ? guestCount : 0,
        message: message.trim(),
      });
      setMessage('');
      setErrors({});
      setSubmittedNotice(true);
      setFilter('semua');
    } catch {
      setSubmitError('Gagal mengirim ucapan. Periksa koneksi internet Anda lalu coba kembali.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="ucapan"
      aria-labelledby="ucapan-heading"
      className="py-20 lg:py-28 border-t border-[var(--color-hairline)] scroll-mt-16"
    >
      <div className="max-w-5xl mx-auto px-6 sm:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5">
            <Reveal className="flex items-center gap-3 mb-2">
              <p className="text-xs text-[var(--color-ink-subtle)] tracking-wide">
                Konfirmasi Kehadiran
              </p>
              <BotanicalSprig
                mode="scroll"
                variant="branch"
                delayMs={180}
                swayDelayMs={600}
                className="w-16 h-5 shrink-0"
              />
            </Reveal>
            <RevealHeading
              as="h2"
              id="ucapan-heading"
              delayMs={90}
              className="font-serif text-[clamp(2rem,3.4vw,2.75rem)] leading-[1.15] font-normal text-[var(--color-ink)]"
            >
              RSVP &amp; Ucapan
            </RevealHeading>
            <Reveal delayMs={160}>
              <p className="mt-3 text-sm leading-relaxed text-[var(--color-ink-muted)] mb-8">
                Mohon kesediaan Anda mengonfirmasi kehadiran serta menuliskan doa terbaik bagi kami.
              </p>
            </Reveal>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <label
                  htmlFor="rsvp-name"
                  className="block text-xs font-medium text-[var(--color-ink)] mb-1.5"
                >
                  Nama Lengkap
                </label>
                <input
                  id="rsvp-name"
                  name="name"
                  type="text"
                  maxLength={80}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) {
                      setErrors((prev) => ({ ...prev, name: undefined }));
                    }
                  }}
                  placeholder="Contoh: Raka Pratama"
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'rsvp-name-error' : undefined}
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:border-[var(--color-sage)] focus:outline-none transition-colors"
                />
                {errors.name && (
                  <p id="rsvp-name-error" className="mt-1.5 text-xs text-red-700" role="alert">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <span className="block text-xs font-medium text-[var(--color-ink)] mb-1.5">
                  Konfirmasi Kehadiran
                </span>
                <div
                  role="group"
                  aria-label="Pilih status kehadiran"
                  className="grid grid-cols-2 gap-1 p-1 bg-[#f1f1ef] rounded-sm"
                >
                  <button
                    type="button"
                    onClick={() => setAttendance('hadir')}
                    aria-pressed={attendance === 'hadir'}
                    className={`py-2 px-3 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                      attendance === 'hadir'
                        ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    Hadir
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttendance('tidak_hadir')}
                    aria-pressed={attendance === 'tidak_hadir'}
                    className={`py-2 px-3 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                      attendance === 'tidak_hadir'
                        ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    Berhalangan
                  </button>
                </div>
              </div>

              {attendance === 'hadir' && (
                <div>
                  <label
                    htmlFor="rsvp-guests"
                    className="block text-xs font-medium text-[var(--color-ink)] mb-1.5"
                  >
                    Jumlah Tamu
                  </label>
                  <select
                    id="rsvp-guests"
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-sm text-[var(--color-ink)] focus:border-[var(--color-sage)] focus:outline-none transition-colors tabular-nums"
                  >
                    {[1, 2, 3, 4, 5].map((count) => (
                      <option key={count} value={count}>
                        {count} orang
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="rsvp-message"
                  className="block text-xs font-medium text-[var(--color-ink)] mb-1.5"
                >
                  Ucapan &amp; Doa
                </label>
                <textarea
                  id="rsvp-message"
                  name="message"
                  rows={4}
                  maxLength={400}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errors.message) {
                      setErrors((prev) => ({ ...prev, message: undefined }));
                    }
                  }}
                  placeholder="Tuliskan ucapan dan doa terbaik untuk kedua mempelai..."
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'rsvp-message-error' : undefined}
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:border-[var(--color-sage)] focus:outline-none transition-colors resize-none"
                />
                {errors.message && (
                  <p id="rsvp-message-error" className="mt-1.5 text-xs text-red-700" role="alert">
                    {errors.message}
                  </p>
                )}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[var(--color-sage)] hover:bg-[var(--color-sage-hover)] disabled:opacity-60 text-white px-6 py-2.5 text-sm font-medium rounded-sm transition-colors duration-200 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  {submitting ? 'Mengirim...' : 'Kirim Ucapan'}
                </button>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Konfirmasi via WhatsApp</span>
                </a>
              </div>

              {submitError && (
                <p role="alert" className="text-xs text-red-700 pt-1">
                  {submitError}
                </p>
              )}

              {submittedNotice && (
                <p
                  role="status"
                  className="text-xs text-[var(--color-sage)] font-medium pt-1"
                >
                  Terima kasih, konfirmasi dan ucapan Anda telah tersimpan.
                </p>
              )}
            </form>
          </div>

          <Reveal
            delayMs={180}
            className="lg:col-span-7 lg:pl-8 lg:border-l lg:border-[var(--color-hairline)]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[var(--color-hairline)]">
              <div
                className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)] tabular-nums whitespace-nowrap"
                data-testid="rsvp-summary"
              >
                <span className="text-[var(--color-ink)] font-medium">
                  {stats.totalWishes} ucapan
                </span>
                <span aria-hidden="true">·</span>
                <span>{stats.attendingCount} hadir</span>
                <span aria-hidden="true">·</span>
                <span>{stats.notAttendingCount} berhalangan</span>
              </div>

              <div
                role="tablist"
                aria-label="Filter daftar ucapan"
                className="inline-flex items-center gap-1 p-1 bg-[#f1f1ef] rounded-sm self-start sm:self-auto"
              >
                {(
                  [
                    { id: 'semua', label: 'Semua' },
                    { id: 'hadir', label: 'Hadir' },
                    { id: 'tidak_hadir', label: 'Berhalangan' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={filter === tab.id}
                    onClick={() => setFilter(tab.id)}
                    className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                      filter === tab.id
                        ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="py-12 text-center">
                <p className="text-sm text-[var(--color-ink-subtle)]">Memuat ucapan...</p>
              </div>
            ) : loadError ? (
              <div className="py-12 text-center">
                <p className="text-sm text-red-700" role="alert">
                  {loadError}
                </p>
              </div>
            ) : visibleWishes.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm text-[var(--color-ink-muted)]">
                  {wishes.length === 0
                    ? 'Belum ada ucapan. Jadilah yang pertama mengirimkan doa restu.'
                    : 'Belum ada ucapan pada kategori ini.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--color-hairline)]" data-testid="wishes-list">
                {visibleWishes.map((entry) => (
                  <li key={entry.id} className="py-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                      <h3 className="text-sm font-medium text-[var(--color-ink)]">
                        {entry.name}
                      </h3>
                      <p className="text-xs text-[var(--color-ink-subtle)] tabular-nums">
                        {entry.attendance === 'hadir'
                          ? `Hadir (${entry.guestCount} orang)`
                          : 'Berhalangan hadir'}
                        <span aria-hidden="true"> · </span>
                        {formatIndonesianShortDate(entry.createdAt)}
                      </p>
                    </div>
                    <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
                      {entry.message}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
