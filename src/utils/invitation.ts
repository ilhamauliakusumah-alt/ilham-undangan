import type {
  AttendanceStatus,
  EventScheduleSettings,
  WeddingEvent,
  WishEntry,
} from '../data/wedding';

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

export function calculateCountdown(targetIso: string, nowMs: number): CountdownParts {
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, isPast: false };
}

export function padTwoDigits(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

export function parseGuestNameFromSearch(search: string): string {
  const fallback = 'Tamu Undangan';
  if (!search) {
    return fallback;
  }
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const raw = params.get('to') ?? params.get('tamu') ?? '';
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return fallback;
  }
  return cleaned.slice(0, 80);
}

export function shouldAutoOpenFromSearch(search: string): boolean {
  if (!search) {
    return false;
  }
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  return params.get('autostart') === '1';
}

export function buildPersonalizedInviteUrl(baseUrl: string, guestName: string): string {
  const cleaned = guestName.replace(/\s+/g, ' ').trim().slice(0, 80);
  const url = new URL(baseUrl);
  url.searchParams.delete('autostart');
  if (cleaned) {
    url.searchParams.set('to', cleaned);
  } else {
    url.searchParams.delete('to');
  }
  url.hash = '';
  return url.toString();
}

function toUtcCalendarStamp(isoString: string): string {
  const date = new Date(isoString);
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function buildGoogleCalendarUrl(event: WeddingEvent, coupleTitle: string): string {
  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.set('action', 'TEMPLATE');
  url.searchParams.set('text', `${event.title} — ${coupleTitle}`);
  url.searchParams.set('dates', `${toUtcCalendarStamp(event.startIso)}/${toUtcCalendarStamp(event.endIso)}`);
  url.searchParams.set('details', `Undangan ${event.title} pernikahan ${coupleTitle}.`);
  url.searchParams.set('location', `${event.venueName}, ${event.address}, ${event.city}`);
  return url.toString();
}

function escapeIcsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export function buildIcsContent(event: WeddingEvent, coupleTitle: string): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Undangan Digital//Ilham & Nazwa//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}-${toUtcCalendarStamp(event.startIso)}@ilham-nazwa`,
    `DTSTAMP:${toUtcCalendarStamp(event.startIso)}`,
    `DTSTART:${toUtcCalendarStamp(event.startIso)}`,
    `DTEND:${toUtcCalendarStamp(event.endIso)}`,
    `SUMMARY:${escapeIcsText(`${event.title} — ${coupleTitle}`)}`,
    `DESCRIPTION:${escapeIcsText(`Undangan ${event.title} pernikahan ${coupleTitle}.`)}`,
    `LOCATION:${escapeIcsText(`${event.venueName}, ${event.address}, ${event.city}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n');
}

export function buildGoogleMapsUrl(query: string): string {
  const url = new URL('https://www.google.com/maps/search/');
  url.searchParams.set('api', '1');
  url.searchParams.set('query', query);
  return url.toString();
}

export interface RsvpInput {
  name: string;
  attendance: AttendanceStatus;
  guestCount: number;
  message: string;
}

export interface RsvpValidationErrors {
  name?: string;
  guestCount?: string;
  message?: string;
}

export function validateRsvpInput(input: RsvpInput): RsvpValidationErrors {
  const errors: RsvpValidationErrors = {};
  const name = input.name.trim();
  const message = input.message.trim();

  if (name.length < 2) {
    errors.name = 'Mohon tuliskan nama lengkap atau panggilan Anda (minimal 2 karakter).';
  } else if (name.length > 80) {
    errors.name = 'Nama maksimal 80 karakter.';
  }

  if (input.attendance === 'hadir') {
    if (!Number.isInteger(input.guestCount) || input.guestCount < 1 || input.guestCount > 5) {
      errors.guestCount = 'Pilih jumlah tamu antara 1 hingga 5 orang.';
    }
  }

  if (message.length < 3) {
    errors.message = 'Mohon tuliskan ucapan atau doa singkat (minimal 3 karakter).';
  } else if (message.length > 400) {
    errors.message = 'Ucapan maksimal 400 karakter.';
  }

  return errors;
}

export interface RsvpStats {
  totalWishes: number;
  attendingCount: number;
  notAttendingCount: number;
  totalGuestsConfirmed: number;
}

export function computeRsvpStats(entries: WishEntry[]): RsvpStats {
  let attendingCount = 0;
  let notAttendingCount = 0;
  let totalGuestsConfirmed = 0;

  for (const entry of entries) {
    if (entry.attendance === 'hadir') {
      attendingCount += 1;
      totalGuestsConfirmed += Math.max(1, Math.floor(entry.guestCount || 1));
    } else {
      notAttendingCount += 1;
    }
  }

  return {
    totalWishes: entries.length,
    attendingCount,
    notAttendingCount,
    totalGuestsConfirmed,
  };
}

export type WishFilter = 'semua' | AttendanceStatus;

export function filterWishes(entries: WishEntry[], filter: WishFilter): WishEntry[] {
  if (filter === 'semua') {
    return entries;
  }
  return entries.filter((entry) => entry.attendance === filter);
}

export function buildWhatsappRsvpUrl(phoneNumber: string, coupleTitle: string, input: RsvpInput): string {
  const statusText = input.attendance === 'hadir' ? `Hadir (${input.guestCount} orang)` : 'Berhalangan hadir';
  const name = input.name.trim() || 'Tamu Undangan';
  const messageText = input.message.trim();
  const lines = [
    `Assalamu'alaikum, saya ${name}.`,
    `Konfirmasi kehadiran untuk pernikahan ${coupleTitle}: ${statusText}.`,
  ];
  if (messageText) {
    lines.push(`Ucapan & doa: "${messageText}"`);
  }
  const cleanPhone = phoneNumber.replace(/[^\d]/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildWhatsappGiftProofUrl(
  phoneNumber: string,
  coupleTitle: string,
  bankName: string,
  accountHolder: string,
): string {
  const digits = phoneNumber.replace(/[^\d]/g, '');
  const normalizedPhone = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const text = `Assalamu'alaikum, saya ingin mengirimkan bukti transfer tanda kasih untuk pernikahan ${coupleTitle} (${bankName} a.n. ${accountHolder}).`;
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(text)}`;
}

export function formatIndonesianShortDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatAccountNumberGrouped(raw: string): string {
  const digits = raw.replace(/\s+/g, '');
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export const DATE_ISO_PATTERN = /^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;
export const TIME_24H_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

const ID_WEEKDAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function parseCalendarDate(ymd: string): { year: number; month: number; day: number; date: Date } | null {
  if (!DATE_ISO_PATTERN.test(ymd)) {
    return null;
  }
  const [year, month, day] = ymd.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day, date };
}

export function formatIndonesianFullDate(ymd: string): string {
  const parsed = parseCalendarDate(ymd);
  if (!parsed) {
    return '';
  }
  const weekday = ID_WEEKDAYS[parsed.date.getUTCDay()];
  const monthName = ID_MONTHS[parsed.month - 1];
  return `${weekday}, ${parsed.day} ${monthName} ${parsed.year}`;
}

export function formatIndonesianShortDateLabel(ymd: string): string {
  const parsed = parseCalendarDate(ymd);
  if (!parsed) {
    return '';
  }
  const weekday = ID_WEEKDAYS[parsed.date.getUTCDay()];
  const monthName = ID_MONTHS[parsed.month - 1];
  return `${weekday} · ${parsed.day} ${monthName} ${parsed.year}`;
}

function timeToMinutes(hhmm: string): number {
  const [hours, minutes] = hhmm.split(':').map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${padTwoDigits(hours)}:${padTwoDigits(minutes)}`;
}

export function validateEventScheduleInput(input: EventScheduleSettings): string | null {
  if (!parseCalendarDate(input.eventDate)) {
    return 'Tanggal acara tidak valid. Silakan pilih tanggal yang benar.';
  }
  if (!TIME_24H_PATTERN.test(input.startTime)) {
    return 'Format jam mulai tidak valid (gunakan HH:MM, contoh 08:00).';
  }
  if (!input.untilDone) {
    if (!TIME_24H_PATTERN.test(input.endTime)) {
      return 'Format jam selesai tidak valid (gunakan HH:MM, contoh 14:00).';
    }
    if (timeToMinutes(input.endTime) <= timeToMinutes(input.startTime)) {
      return 'Jam selesai harus lebih besar dari jam mulai.';
    }
  }
  return null;
}

export function formatEventTimeLabel(schedule: EventScheduleSettings): string {
  const startDot = schedule.startTime.replace(':', '.');
  if (schedule.untilDone) {
    return `${startDot} WIB – Selesai`;
  }
  const endDot = schedule.endTime.replace(':', '.');
  return `${startDot} – ${endDot} WIB`;
}

export function buildIsoWithDateTime(baseIso: string, ymd: string, hhmm: string): string {
  const match = baseIso.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}.*)$/);
  if (!match || !parseCalendarDate(ymd) || !TIME_24H_PATTERN.test(hhmm)) {
    return baseIso;
  }
  return `${ymd}T${hhmm}${match[1]}`;
}

export function resolveEventWithSchedule(
  baseEvent: WeddingEvent,
  schedule: EventScheduleSettings,
): WeddingEvent {
  if (validateEventScheduleInput(schedule) !== null) {
    return baseEvent;
  }
  const startIso = buildIsoWithDateTime(baseEvent.startIso, schedule.eventDate, schedule.startTime);
  const effectiveEndTime = schedule.untilDone
    ? minutesToTime(timeToMinutes(schedule.startTime) + 240)
    : schedule.endTime;
  const endIso = buildIsoWithDateTime(baseEvent.endIso, schedule.eventDate, effectiveEndTime);

  return {
    ...baseEvent,
    dateLabel: formatIndonesianFullDate(schedule.eventDate),
    timeLabel: formatEventTimeLabel(schedule),
    startIso,
    endIso,
  };
}
