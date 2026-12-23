import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Check, Copy, Download, LogOut, MessageCircle, Plus, Trash2 } from 'lucide-react';
import {
  DEFAULT_EVENT_SCHEDULE,
  WEDDING_DATA,
  type EventScheduleSettings,
  type WishEntry,
} from '../data/wedding';
import { auth, googleProvider } from '../lib/firebase';
import {
  addGuest,
  checkIsAdmin,
  deleteGuest,
  deleteWish,
  saveEventSchedule,
  subscribeGuests,
  subscribeWishes,
  updateGuestSentStatus,
  type GuestRecord,
} from '../lib/weddingStore';
import {
  buildGuestShareUrl,
  buildWhatsappInviteMessage,
  buildWhatsappShareUrl,
  buildWishesCsv,
  parseBulkGuestNames,
} from '../utils/admin';
import {
  computeRsvpStats,
  filterWishes,
  formatEventTimeLabel,
  formatIndonesianFullDate,
  formatIndonesianShortDate,
  formatIndonesianShortDateLabel,
  validateEventScheduleInput,
  type WishFilter,
} from '../utils/invitation';

interface AdminPanelProps {
  onBackToInvitation: () => void;
  schedule?: EventScheduleSettings;
}

type AdminTab = 'rsvp' | 'guests' | 'settings';

async function copyToClipboard(value: string): Promise<boolean> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fallback below
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  return ok;
}

export function AdminPanel({
  onBackToInvitation,
  schedule = DEFAULT_EVENT_SCHEDULE,
}: AdminPanelProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('rsvp');

  // Wishes state
  const [wishes, setWishes] = useState<WishEntry[]>([]);
  const [wishesLoading, setWishesLoading] = useState(false);
  const [wishFilter, setWishFilter] = useState<WishFilter>('semua');
  const [wishSearch, setWishSearch] = useState('');
  const [confirmDeleteWishId, setConfirmDeleteWishId] = useState<string | null>(null);

  // Guests state
  const [guests, setGuests] = useState<GuestRecord[]>([]);
  const [guestsLoading, setGuestsLoading] = useState(false);
  const [guestSearch, setGuestSearch] = useState('');
  const [newGuestName, setNewGuestName] = useState('');
  const [newGuestNote, setNewGuestNote] = useState('');
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [savingGuest, setSavingGuest] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);
  const [copiedGuestId, setCopiedGuestId] = useState<string | null>(null);
  const [confirmDeleteGuestId, setConfirmDeleteGuestId] = useState<string | null>(null);

  // Event schedule state
  const [eventDate, setEventDate] = useState(schedule.eventDate);
  const [startTime, setStartTime] = useState(schedule.startTime);
  const [endTime, setEndTime] = useState(schedule.endTime);
  const [untilDone, setUntilDone] = useState(schedule.untilDone);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleSaved, setScheduleSaved] = useState(false);

  useEffect(() => {
    setEventDate(schedule.eventDate);
    setStartTime(schedule.startTime);
    setEndTime(schedule.endTime);
    setUntilDone(schedule.untilDone);
  }, [schedule.eventDate, schedule.startTime, schedule.endTime, schedule.untilDone]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      try {
        const allowed = await checkIsAdmin(nextUser);
        setIsAdmin(allowed);
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !isAdmin || !uid) {
      return;
    }
    setWishesLoading(true);
    const unsubscribe = subscribeWishes(
      (entries) => {
        setWishes(entries);
        setWishesLoading(false);
      },
      () => {
        setWishesLoading(false);
      },
    );
    return unsubscribe;
  }, [authReady, isAdmin, uid]);

  useEffect(() => {
    if (!authReady || !isAdmin || !uid) {
      return;
    }
    setGuestsLoading(true);
    const unsubscribe = subscribeGuests(
      uid,
      (entries) => {
        setGuests(entries);
        setGuestsLoading(false);
      },
      () => {
        setGuestsLoading(false);
      },
    );
    return unsubscribe;
  }, [authReady, isAdmin, uid]);

  const handleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError('Gagal masuk dengan Google. Pastikan popup tidak diblokir lalu coba lagi.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const stats = useMemo(() => computeRsvpStats(wishes), [wishes]);

  const visibleWishes = useMemo(() => {
    const byStatus = filterWishes(wishes, wishFilter);
    const q = wishSearch.trim().toLowerCase();
    if (!q) {
      return byStatus;
    }
    return byStatus.filter(
      (entry) =>
        entry.name.toLowerCase().includes(q) || entry.message.toLowerCase().includes(q),
    );
  }, [wishes, wishFilter, wishSearch]);

  const visibleGuests = useMemo(() => {
    const q = guestSearch.trim().toLowerCase();
    if (!q) {
      return guests;
    }
    return guests.filter(
      (guest) =>
        guest.name.toLowerCase().includes(q) || guest.note.toLowerCase().includes(q),
    );
  }, [guests, guestSearch]);

  const sentCount = useMemo(
    () => guests.filter((guest) => guest.inviteSent).length,
    [guests],
  );

  const handleExportCsv = () => {
    const csv = buildWishesCsv(wishes);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rekap-rsvp-ilham-nazwa.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDeleteWish = async (wishId: string) => {
    try {
      await deleteWish(wishId);
      setConfirmDeleteWishId(null);
    } catch {
      setConfirmDeleteWishId(null);
    }
  };

  const handleAddGuest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!uid) {
      return;
    }
    const cleanName = newGuestName.replace(/\s+/g, ' ').trim();
    if (!cleanName) {
      setGuestError('Masukkan nama tamu terlebih dahulu.');
      return;
    }
    setGuestError(null);
    setSavingGuest(true);
    try {
      await addGuest(uid, cleanName, newGuestNote);
      setNewGuestName('');
      setNewGuestNote('');
    } catch {
      setGuestError('Gagal menyimpan nama tamu. Silakan coba kembali.');
    } finally {
      setSavingGuest(false);
    }
  };

  const handleBulkAdd = async () => {
    if (!uid) {
      return;
    }
    const names = parseBulkGuestNames(bulkText);
    if (names.length === 0) {
      setGuestError('Masukkan minimal satu nama tamu (satu nama per baris).');
      return;
    }
    setGuestError(null);
    setSavingGuest(true);
    try {
      for (const name of names.slice(0, 50)) {
        await addGuest(uid, name, '');
      }
      setBulkText('');
      setBulkOpen(false);
    } catch {
      setGuestError('Sebagian tamu gagal disimpan. Silakan coba kembali.');
    } finally {
      setSavingGuest(false);
    }
  };

  const handleCopyGuestLink = async (guest: GuestRecord) => {
    const shareUrl = buildGuestShareUrl(window.location.href, guest.name);
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setCopiedGuestId(guest.id);
      window.setTimeout(() => {
        setCopiedGuestId((curr) => (curr === guest.id ? null : curr));
      }, 2000);
    }
  };

  const handleToggleSent = async (guest: GuestRecord) => {
    await updateGuestSentStatus(guest.id, !guest.inviteSent);
  };

  const handleDeleteGuest = async (guestId: string) => {
    await deleteGuest(guestId);
    setConfirmDeleteGuestId(null);
  };

  const handleSaveSchedule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const candidate: EventScheduleSettings = {
      eventDate: eventDate.trim(),
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      untilDone,
    };
    const errorMessage = validateEventScheduleInput(candidate);
    setScheduleError(errorMessage);
    setScheduleSaved(false);
    if (errorMessage) {
      return;
    }
    setSavingSchedule(true);
    try {
      await saveEventSchedule(candidate);
      setScheduleSaved(true);
      window.setTimeout(() => setScheduleSaved(false), 3200);
    } catch {
      setScheduleError('Gagal menyimpan jadwal acara. Pastikan akun admin terhubung lalu coba kembali.');
    } finally {
      setSavingSchedule(false);
    }
  };

  const activeDateFull = useMemo(
    () => formatIndonesianFullDate(schedule.eventDate) || WEDDING_DATA.dateFull,
    [schedule.eventDate],
  );

  const activeDateShort = useMemo(
    () => formatIndonesianShortDateLabel(schedule.eventDate) || WEDDING_DATA.dateShort,
    [schedule.eventDate],
  );

  const previewDateFull = useMemo(
    () => formatIndonesianFullDate(eventDate.trim()) || '—',
    [eventDate],
  );

  const previewTimeLabel = useMemo(() => {
    const candidate: EventScheduleSettings = {
      eventDate: eventDate.trim(),
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      untilDone,
    };
    if (validateEventScheduleInput(candidate) !== null) {
      return '—';
    }
    return formatEventTimeLabel(candidate);
  }, [eventDate, startTime, endTime, untilDone]);

  if (!authReady) {
    return (
      <main className="min-h-screen bg-[var(--color-canvas)] flex items-center justify-center px-6">
        <p className="text-sm text-[var(--color-ink-subtle)]">Memeriksa akses admin...</p>
      </main>
    );
  }

  if (!user || !isAdmin) {
    return (
      <main className="min-h-screen bg-[var(--color-canvas)] flex flex-col items-center justify-between px-6 py-12">
        <div className="text-xs text-[var(--color-ink-subtle)] tracking-wide">
          {WEDDING_DATA.coupleTitle} · Panel Admin
        </div>

        <section className="w-full max-w-md text-center border-t border-b border-[var(--color-hairline)] py-12 px-4">
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[var(--color-ink)] mb-3">
            Panel Admin Mempelai
          </h1>
          <p className="text-sm leading-relaxed text-[var(--color-ink-muted)] mb-8">
            Masuk dengan akun Google terdaftar untuk memantau konfirmasi RSVP, mengelola ucapan, serta mengatur daftar tautan tamu undangan.
          </p>

          {user && !isAdmin && (
            <div className="mb-6 text-xs text-red-700 leading-relaxed" role="alert">
              Akun <span className="font-medium">{user.email}</span> tidak memiliki akses admin. Silakan keluar dan masuk menggunakan akun Google pemilik undangan.
            </div>
          )}

          {authError && (
            <p className="mb-5 text-xs text-red-700" role="alert">
              {authError}
            </p>
          )}

          <div className="flex flex-col items-center gap-3">
            {!user ? (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={authLoading}
                className="w-full sm:w-auto bg-[var(--color-sage)] hover:bg-[var(--color-sage-hover)] disabled:opacity-60 text-white px-7 py-3 text-sm font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                {authLoading ? 'Menghubungkan...' : 'Masuk dengan Google'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full sm:w-auto bg-[var(--color-ink)] hover:bg-[var(--color-sage)] text-white px-7 py-3 text-sm font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Ganti Akun Google
              </button>
            )}

            <button
              type="button"
              onClick={onBackToInvitation}
              className="mt-2 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] underline underline-offset-4 decoration-[var(--color-hairline)] hover:decoration-[var(--color-ink)] cursor-pointer whitespace-nowrap"
            >
              Kembali ke Undangan
            </button>
          </div>
        </section>

        <div className="text-xs text-[var(--color-ink-subtle)]">
          Akses terbatas khusus pemilik undangan
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink)]">
      <header className="sticky top-0 z-30 h-14 bg-[var(--color-canvas)]/95 backdrop-blur-sm border-b border-[var(--color-hairline)]">
        <div className="max-w-5xl mx-auto h-full px-6 sm:px-10 flex items-center justify-between gap-8">
          <span className="font-serif text-xl font-medium tracking-tight text-[var(--color-ink)] whitespace-nowrap shrink-0">
            Panel Admin
          </span>

          <nav aria-label="Navigasi panel admin" className="hidden sm:flex items-center gap-7 text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('rsvp')}
              className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'rsvp'
                  ? 'text-[var(--color-ink)] underline underline-offset-8 decoration-[var(--color-sage)]'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              RSVP &amp; Ucapan
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guests')}
              className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'guests'
                  ? 'text-[var(--color-ink)] underline underline-offset-8 decoration-[var(--color-sage)]'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              Daftar Tamu
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'settings'
                  ? 'text-[var(--color-ink)] underline underline-offset-8 decoration-[var(--color-sage)]'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              Tanggal &amp; Jam
            </button>
          </nav>

          <button
            type="button"
            onClick={onBackToInvitation}
            className="bg-[var(--color-sage)] hover:bg-[var(--color-sage-hover)] text-white px-4 py-2 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Lihat Undangan
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 sm:px-10 py-10 sm:py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[var(--color-hairline)]">
          <div>
            <p className="text-xs text-[var(--color-ink-subtle)] mb-1">
              {WEDDING_DATA.coupleTitle} · {activeDateShort}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[var(--color-ink)]">
              {activeTab === 'rsvp'
                ? 'Rekap RSVP & Ucapan'
                : activeTab === 'guests'
                  ? 'Daftar Tamu & Tautan'
                  : 'Tanggal & Jam Acara'}
            </h1>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="text-[var(--color-ink-muted)] truncate max-w-[200px]">
              {user.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Mobile tab switcher */}
        <div className="flex sm:hidden items-center gap-1 p-1 bg-[#f1f1ef] rounded-sm mt-6">
          <button
            type="button"
            onClick={() => setActiveTab('rsvp')}
            className={`flex-1 py-2 text-xs font-medium rounded-sm cursor-pointer ${
              activeTab === 'rsvp'
                ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                : 'text-[var(--color-ink-muted)]'
            }`}
          >
            RSVP &amp; Ucapan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guests')}
            className={`flex-1 py-2 text-xs font-medium rounded-sm cursor-pointer ${
              activeTab === 'guests'
                ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                : 'text-[var(--color-ink-muted)]'
            }`}
          >
            Daftar Tamu
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-2 text-xs font-medium rounded-sm cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                : 'text-[var(--color-ink-muted)]'
            }`}
          >
            Tanggal &amp; Jam
          </button>
        </div>

        {activeTab === 'rsvp' ? (
          <section className="mt-8">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pb-8 border-b border-[var(--color-hairline)]">
              <div>
                <p className="text-xs text-[var(--color-ink-subtle)] mb-1">Total Ucapan</p>
                <p className="font-sans text-3xl font-normal tracking-[-0.02em] text-[var(--color-ink)] tabular-nums">
                  {stats.totalWishes}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-ink-subtle)] mb-1">Konfirmasi Hadir</p>
                <p className="font-sans text-3xl font-normal tracking-[-0.02em] text-[var(--color-ink)] tabular-nums">
                  {stats.attendingCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-ink-subtle)] mb-1">Total Tamu Hadir</p>
                <p className="font-sans text-3xl font-normal tracking-[-0.02em] text-[var(--color-sage)] tabular-nums">
                  {stats.totalGuestsConfirmed}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-ink-subtle)] mb-1">Berhalangan</p>
                <p className="font-sans text-3xl font-normal tracking-[-0.02em] text-[var(--color-ink)] tabular-nums">
                  {stats.notAttendingCount}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-6 border-b border-[var(--color-hairline)]">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="search"
                  value={wishSearch}
                  onChange={(e) => setWishSearch(e.target.value)}
                  placeholder="Cari nama atau ucapan..."
                  aria-label="Cari nama atau ucapan"
                  className="px-3.5 py-2 text-xs bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-sm text-[var(--color-ink)] w-full sm:w-64 focus:border-[var(--color-sage)] focus:outline-none"
                />

                <div
                  role="tablist"
                  aria-label="Filter status RSVP"
                  className="inline-flex items-center gap-1 p-1 bg-[#f1f1ef] rounded-sm"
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
                      aria-selected={wishFilter === tab.id}
                      onClick={() => setWishFilter(tab.id)}
                      className={`px-3 py-1 text-xs font-medium rounded-sm cursor-pointer whitespace-nowrap ${
                        wishFilter === tab.id
                          ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-sm'
                          : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={wishes.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[var(--color-hairline)] hover:border-[var(--color-sage)] disabled:opacity-50 bg-[var(--color-surface)] rounded-sm cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unduh CSV</span>
              </button>
            </div>

            {wishesLoading ? (
              <p className="py-12 text-center text-sm text-[var(--color-ink-subtle)]">
                Memuat data RSVP...
              </p>
            ) : visibleWishes.length === 0 ? (
              <p className="py-12 text-center text-sm text-[var(--color-ink-muted)]">
                Belum ada data RSVP yang cocok.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-hairline)]">
                {visibleWishes.map((entry) => (
                  <li key={entry.id} className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 mb-1">
                        <h2 className="text-sm font-medium text-[var(--color-ink)]">
                          {entry.name}
                        </h2>
                        <span className="text-xs text-[var(--color-ink-subtle)] tabular-nums">
                          {entry.attendance === 'hadir'
                            ? `Hadir (${entry.guestCount} orang)`
                            : 'Berhalangan'}
                          {' · '}
                          {formatIndonesianShortDate(entry.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
                        {entry.message}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {confirmDeleteWishId === entry.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDeleteWish(entry.id)}
                            className="px-3 py-1.5 text-xs font-medium bg-red-700 text-white rounded-sm cursor-pointer whitespace-nowrap"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteWishId(null)}
                            className="px-3 py-1.5 text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer whitespace-nowrap"
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteWishId(entry.id)}
                          aria-label={`Hapus ucapan dari ${entry.name}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[var(--color-ink-muted)] hover:text-red-700 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : activeTab === 'guests' ? (
          <section className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--color-hairline)]">
              <div className="flex items-center gap-2 text-xs text-[var(--color-ink-muted)] tabular-nums">
                <span className="text-[var(--color-ink)] font-medium">
                  {guests.length} tamu terdaftar
                </span>
                <span aria-hidden="true">·</span>
                <span>{sentCount} sudah dikirim</span>
                <span aria-hidden="true">·</span>
                <span>{Math.max(0, guests.length - sentCount)} belum dikirim</span>
              </div>

              <button
                type="button"
                onClick={() => setBulkOpen((prev) => !prev)}
                className="text-xs font-medium text-[var(--color-sage)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                {bulkOpen ? 'Tutup Input Banyak' : 'Tambah Banyak Sekaligus'}
              </button>
            </div>

            {bulkOpen ? (
              <div className="py-6 border-b border-[var(--color-hairline)] space-y-3">
                <label
                  htmlFor="bulk-guest-textarea"
                  className="block text-xs font-medium text-[var(--color-ink)]"
                >
                  Tempel Daftar Nama Tamu (satu nama per baris, maks. 50 sekaligus)
                </label>
                <textarea
                  id="bulk-guest-textarea"
                  rows={5}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={'Keluarga Bapak Hendra\nRaka Pratama\nDinda & Partner'}
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-sm text-[var(--color-ink)] focus:border-[var(--color-sage)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleBulkAdd}
                  disabled={savingGuest}
                  className="bg-[var(--color-sage)] hover:bg-[var(--color-sage-hover)] disabled:opacity-60 text-white px-5 py-2 text-xs font-medium rounded-sm cursor-pointer whitespace-nowrap"
                >
                  {savingGuest ? 'Menyimpan...' : 'Simpan Semua Tamu'}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleAddGuest}
                className="py-6 border-b border-[var(--color-hairline)] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-5">
                  <label
                    htmlFor="admin-guest-name"
                    className="block text-xs font-medium text-[var(--color-ink)] mb-1.5"
                  >
                    Nama Tamu
                  </label>
                  <input
                    id="admin-guest-name"
                    type="text"
                    maxLength={80}
                    value={newGuestName}
                    onChange={(e) => {
                      setNewGuestName(e.target.value);
                      if (guestError) {
                        setGuestError(null);
                      }
                    }}
                    placeholder="Contoh: Keluarga Bapak Hendra"
                    className="w-full px-3.5 py-2 text-sm bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-sm text-[var(--color-ink)] focus:border-[var(--color-sage)] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label
                    htmlFor="admin-guest-note"
                    className="block text-xs font-medium text-[var(--color-ink)] mb-1.5"
                  >
                    Catatan (opsional)
                  </label>
                  <input
                    id="admin-guest-note"
                    type="text"
                    maxLength={120}
                    value={newGuestNote}
                    onChange={(e) => setNewGuestNote(e.target.value)}
                    placeholder="Misal: Keluarga Bandung / Rekan kerja"
                    className="w-full px-3.5 py-2 text-sm bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-sm text-[var(--color-ink)] focus:border-[var(--color-sage)] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={savingGuest}
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-[var(--color-sage)] hover:bg-[var(--color-sage-hover)] disabled:opacity-60 text-white px-4 py-2 text-sm font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>{savingGuest ? 'Menyimpan...' : 'Tambah Tamu'}</span>
                  </button>
                </div>
              </form>
            )}

            {guestError && (
              <p role="alert" className="pt-3 text-xs text-red-700">
                {guestError}
              </p>
            )}

            <div className="py-5 border-b border-[var(--color-hairline)]">
              <input
                type="search"
                value={guestSearch}
                onChange={(e) => setGuestSearch(e.target.value)}
                placeholder="Cari nama atau catatan tamu..."
                aria-label="Cari nama atau catatan tamu"
                className="px-3.5 py-2 text-xs bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-sm text-[var(--color-ink)] w-full sm:w-72 focus:border-[var(--color-sage)] focus:outline-none"
              />
            </div>

            {guestsLoading ? (
              <p className="py-12 text-center text-sm text-[var(--color-ink-subtle)]">
                Memuat daftar tamu...
              </p>
            ) : visibleGuests.length === 0 ? (
              <p className="py-12 text-center text-sm text-[var(--color-ink-muted)]">
                Belum ada tamu terdaftar. Tambahkan nama tamu di atas untuk mulai membuat dan mengirim tautan undangan.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-hairline)]">
                {visibleGuests.map((guest) => {
                  const shareUrl = buildGuestShareUrl(window.location.href, guest.name);
                  const waMessage = buildWhatsappInviteMessage({
                    guestName: guest.name,
                    coupleFullNames: WEDDING_DATA.fullCoupleNames,
                    dateFull: activeDateFull,
                    address: `${WEDDING_DATA.events[0].address}, ${WEDDING_DATA.events[0].city}`,
                    inviteUrl: shareUrl,
                  });
                  const waUrl = buildWhatsappShareUrl(waMessage);
                  const isCopied = copiedGuestId === guest.id;

                  return (
                    <li
                      key={guest.id}
                      className="py-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--color-ink)]">
                          {guest.name}
                        </p>
                        <p className="text-xs text-[var(--color-ink-subtle)] mt-0.5">
                          {guest.inviteSent ? 'Sudah dikirim' : 'Belum dikirim'}
                          {guest.note ? ` · ${guest.note}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => handleToggleSent(guest)}
                          className={`px-3 py-1.5 border rounded-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            guest.inviteSent
                              ? 'border-[var(--color-sage)] text-[var(--color-sage)] bg-[var(--color-sage-soft)]'
                              : 'border-[var(--color-hairline)] text-[var(--color-ink-muted)] hover:border-[var(--color-ink)]'
                          }`}
                        >
                          {guest.inviteSent ? 'Terkirim' : 'Tandai Terkirim'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyGuestLink(guest)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-[var(--color-hairline)] hover:border-[var(--color-sage)] bg-[var(--color-surface)] rounded-sm text-[var(--color-ink)] cursor-pointer whitespace-nowrap"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[var(--color-sage)]" aria-hidden="true" />
                              <span>Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Salin Tautan</span>
                            </>
                          )}
                        </button>

                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-[var(--color-hairline)] hover:border-[var(--color-sage)] bg-[var(--color-surface)] rounded-sm text-[var(--color-ink)] whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Kirim WA</span>
                        </a>

                        {confirmDeleteGuestId === guest.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDeleteGuest(guest.id)}
                              className="px-2.5 py-1.5 bg-red-700 text-white rounded-sm font-medium cursor-pointer whitespace-nowrap"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteGuestId(null)}
                              className="px-2 py-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer whitespace-nowrap"
                            >
                              Batal
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteGuestId(guest.id)}
                            aria-label={`Hapus tamu ${guest.name}`}
                            className="p-1.5 text-[var(--color-ink-muted)] hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ) : (
          <section className="mt-8 max-w-lg">
            <div className="pb-6 border-b border-[var(--color-hairline)]">
              <p className="text-xs text-[var(--color-ink-subtle)] mb-1">
                Pratinjau di Undangan
              </p>
              <p className="font-serif text-2xl text-[var(--color-ink)]">
                {WEDDING_DATA.events[0].title}
              </p>
              <p className="text-sm text-[var(--color-ink-muted)] mt-1 tabular-nums">
                <span className="text-[var(--color-ink)] font-medium">{previewDateFull}</span> ·{' '}
                <span className="text-[var(--color-ink)] font-medium">{previewTimeLabel}</span>
              </p>
            </div>

            <form onSubmit={handleSaveSchedule} noValidate className="pt-6 space-y-5">
              <div>
                <label
                  htmlFor="admin-event-date"
                  className="block text-xs font-medium text-[var(--color-ink)] mb-1.5"
                >
                  Tanggal Acara
                </label>
                <input
                  id="admin-event-date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => {
                    setEventDate(e.target.value);
                    if (scheduleError) setScheduleError(null);
                    if (scheduleSaved) setScheduleSaved(false);
                  }}
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-sm text-[var(--color-ink)] focus:border-[var(--color-sage)] focus:outline-none tabular-nums"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="admin-start-time"
                    className="block text-xs font-medium text-[var(--color-ink)] mb-1.5"
                  >
                    Jam Mulai (WIB)
                  </label>
                  <input
                    id="admin-start-time"
                    type="time"
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      if (scheduleError) setScheduleError(null);
                      if (scheduleSaved) setScheduleSaved(false);
                    }}
                    className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-sm text-[var(--color-ink)] focus:border-[var(--color-sage)] focus:outline-none tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-end-time"
                    className="block text-xs font-medium text-[var(--color-ink)] mb-1.5"
                  >
                    Jam Selesai (WIB)
                  </label>
                  <input
                    id="admin-end-time"
                    type="time"
                    value={endTime}
                    disabled={untilDone}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      if (scheduleError) setScheduleError(null);
                      if (scheduleSaved) setScheduleSaved(false);
                    }}
                    className="w-full px-3.5 py-2.5 text-sm bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-sm text-[var(--color-ink)] disabled:opacity-45 disabled:bg-[#f1f1ef] focus:border-[var(--color-sage)] focus:outline-none tabular-nums"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 text-sm text-[var(--color-ink)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={untilDone}
                  onChange={(e) => {
                    setUntilDone(e.target.checked);
                    if (scheduleError) setScheduleError(null);
                    if (scheduleSaved) setScheduleSaved(false);
                  }}
                  className="h-4 w-4 accent-[var(--color-sage)] cursor-pointer"
                />
                <span>Sampai selesai</span>
              </label>

              <p className="text-xs leading-relaxed text-[var(--color-ink-subtle)]">
                Perubahan otomatis memperbarui tanggal dan waktu pada sampul, bagian utama, <strong>Waktu &amp; Tempat</strong>, hitung mundur, pesan undangan WhatsApp, Google Calendar, dan file kalender <code>.ics</code>.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={savingSchedule}
                  className="bg-[var(--color-sage)] hover:bg-[var(--color-sage-hover)] disabled:opacity-60 text-white px-6 py-2.5 text-sm font-medium rounded-sm transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {savingSchedule ? 'Menyimpan...' : 'Simpan Jadwal'}
                </button>
              </div>

              {scheduleError && (
                <p role="alert" className="text-xs text-red-700">
                  {scheduleError}
                </p>
              )}

              {scheduleSaved && (
                <p role="status" className="text-xs text-[var(--color-sage)] font-medium">
                  Tanggal dan jam acara berhasil disimpan serta langsung aktif di undangan.
                </p>
              )}
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
