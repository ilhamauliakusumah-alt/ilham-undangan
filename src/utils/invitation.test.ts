import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleCalendarUrl,
  buildIcsContent,
  buildPersonalizedInviteUrl,
  buildWhatsappGiftProofUrl,
  buildWhatsappRsvpUrl,
  calculateCountdown,
  computeRsvpStats,
  filterWishes,
  formatAccountNumberGrouped,
  formatEventTimeLabel,
  formatIndonesianFullDate,
  formatIndonesianShortDate,
  formatIndonesianShortDateLabel,
  padTwoDigits,
  parseGuestNameFromSearch,
  resolveEventWithSchedule,
  shouldAutoOpenFromSearch,
  validateEventScheduleInput,
  validateRsvpInput,
} from './invitation';
import type { WeddingEvent, WishEntry } from '../data/wedding';

test('calculateCountdown returns exact breakdown for future date', () => {
  const now = new Date('2027-05-14T06:58:55+07:00').getTime();
  const res = calculateCountdown('2027-05-15T08:00:00+07:00', now);
  assert.deepEqual(res, { days: 1, hours: 1, minutes: 1, seconds: 5, isPast: false });
});

test('calculateCountdown clamps to zero when target date has passed', () => {
  const now = new Date('2027-06-01T00:00:00+07:00').getTime();
  const res = calculateCountdown('2027-05-15T08:00:00+07:00', now);
  assert.deepEqual(res, { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true });
});

test('padTwoDigits formats single and double digits', () => {
  assert.equal(padTwoDigits(4), '04');
  assert.equal(padTwoDigits(12), '12');
  assert.equal(padTwoDigits(-3), '00');
});

test('parseGuestNameFromSearch reads ?to= and normalizes whitespace', () => {
  assert.equal(parseGuestNameFromSearch('?to=Budi%20%20Santoso'), 'Budi Santoso');
  assert.equal(parseGuestNameFromSearch('?tamu=Siti+Aminah'), 'Siti Aminah');
  assert.equal(parseGuestNameFromSearch(''), 'Tamu Undangan');
  assert.equal(parseGuestNameFromSearch('?to=%20%20'), 'Tamu Undangan');
});

test('shouldAutoOpenFromSearch detects autostart=1', () => {
  assert.equal(shouldAutoOpenFromSearch('?autostart=1'), true);
  assert.equal(shouldAutoOpenFromSearch('?to=Andi&autostart=1'), true);
  assert.equal(shouldAutoOpenFromSearch('?to=Andi'), false);
});

test('buildPersonalizedInviteUrl strips autostart and encodes guest name', () => {
  const link = buildPersonalizedInviteUrl('https://contoh.id/?autostart=1#rsvp', 'Raka Pratama');
  assert.equal(link, 'https://contoh.id/?to=Raka+Pratama');
});

const sampleEvent: WeddingEvent = {
  id: 'intimate',
  order: '01',
  title: 'Intimate',
  dateLabel: 'Minggu, 17 Januari 2027',
  timeLabel: '08.00 – 14.00 WIB',
  startIso: '2027-01-17T08:00:00+07:00',
  endIso: '2027-01-17T14:00:00+07:00',
  venueName: 'Kediaman Mempelai',
  address: 'Jalan Sangkuriang Barat 3, Kp. Babakan Anggaraja 001/006',
  city: 'Cipageran, Cimahi Utara',
  mapsQuery: 'Cipageran, Cimahi Utara',
};

test('buildGoogleCalendarUrl includes title, UTC dates, and location', () => {
  const url = buildGoogleCalendarUrl(sampleEvent, 'Ilham & Nazwa');
  assert.ok(url.includes('calendar.google.com/calendar/render'));
  assert.ok(url.includes('20270117T010000Z%2F20270117T070000Z'));
  assert.ok(url.includes('Intimate'));
});

test('buildIcsContent produces valid VCALENDAR payload', () => {
  const ics = buildIcsContent(sampleEvent, 'Ilham & Nazwa');
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.includes('DTSTART:20270117T010000Z'));
  assert.ok(ics.includes('DTEND:20270117T070000Z'));
  assert.ok(ics.endsWith('END:VCALENDAR'));
});

test('validateRsvpInput catches empty fields and accepts valid input', () => {
  const invalid = validateRsvpInput({ name: ' ', attendance: 'hadir', guestCount: 0, message: 'ok' });
  assert.ok(invalid.name);
  assert.ok(invalid.guestCount);
  assert.ok(invalid.message);

  const valid = validateRsvpInput({
    name: 'Raka Pratama',
    attendance: 'hadir',
    guestCount: 2,
    message: 'Selamat menempuh hidup baru!',
  });
  assert.deepEqual(valid, {});

  const validAbsent = validateRsvpInput({
    name: 'Raka Pratama',
    attendance: 'tidak_hadir',
    guestCount: 0,
    message: 'Maaf belum bisa hadir, doa terbaik.',
  });
  assert.deepEqual(validAbsent, {});
});

test('computeRsvpStats and filterWishes summarize and filter entries', () => {
  const entries: WishEntry[] = [
    { id: '1', name: 'A', attendance: 'hadir', guestCount: 2, message: 'Selamat', createdAt: '2026-12-20T00:00:00Z' },
    { id: '2', name: 'B', attendance: 'tidak_hadir', guestCount: 0, message: 'Maaf', createdAt: '2026-12-21T00:00:00Z' },
    { id: '3', name: 'C', attendance: 'hadir', guestCount: 1, message: 'Amin', createdAt: '2026-12-22T00:00:00Z' },
  ];
  assert.deepEqual(computeRsvpStats(entries), {
    totalWishes: 3,
    attendingCount: 2,
    notAttendingCount: 1,
    totalGuestsConfirmed: 3,
  });
  assert.equal(filterWishes(entries, 'semua').length, 3);
  assert.equal(filterWishes(entries, 'hadir').length, 2);
  assert.equal(filterWishes(entries, 'tidak_hadir').length, 1);
});

test('buildWhatsappRsvpUrl encodes guest confirmation message', () => {
  const url = buildWhatsappRsvpUrl('+62 812-3456-7890', 'Ilham & Nazwa', {
    name: 'Raka',
    attendance: 'hadir',
    guestCount: 2,
    message: 'Bahagia selalu',
  });
  assert.ok(url.startsWith('https://wa.me/6281234567890?text='));
  assert.ok(url.includes(encodeURIComponent('Hadir (2 orang)')));
});

test('buildWhatsappGiftProofUrl normalizes leading zero to 62 and encodes gift details', () => {
  const url = buildWhatsappGiftProofUrl(
    '082246736493',
    'Ilham & Nazwa',
    'Bank BCA',
    'Nazwa Putri Amelia',
  );
  assert.ok(url.startsWith('https://wa.me/6282246736493?text='));
  assert.ok(url.includes(encodeURIComponent('bukti transfer tanda kasih')));
  assert.ok(url.includes(encodeURIComponent('Bank BCA')));
  assert.ok(url.includes(encodeURIComponent('Nazwa Putri Amelia')));
});

test('format helpers output clean Indonesian date and grouped account numbers', () => {
  assert.equal(formatIndonesianShortDate('2026-12-21T14:40:00+07:00'), '21 Des 2026');
  assert.equal(formatAccountNumberGrouped('1234567890'), '1234 5678 90');
});

test('event schedule helpers validate, format, and resolve date and ISO times cleanly', () => {
  assert.equal(formatIndonesianFullDate('2027-01-17'), 'Minggu, 17 Januari 2027');
  assert.equal(formatIndonesianShortDateLabel('2027-02-20'), 'Sabtu · 20 Februari 2027');
  assert.equal(formatIndonesianFullDate('2027-02-30'), '');

  assert.equal(
    validateEventScheduleInput({
      eventDate: '2027-02-20',
      startTime: '09:30',
      endTime: '15:00',
      untilDone: false,
    }),
    null,
  );
  assert.ok(
    validateEventScheduleInput({
      eventDate: '2027-02-30',
      startTime: '09:30',
      endTime: '15:00',
      untilDone: false,
    }),
  );
  assert.ok(
    validateEventScheduleInput({
      eventDate: '2027-01-17',
      startTime: '25:00',
      endTime: '15:00',
      untilDone: false,
    }),
  );
  assert.ok(
    validateEventScheduleInput({
      eventDate: '2027-01-17',
      startTime: '14:00',
      endTime: '10:00',
      untilDone: false,
    }),
  );
  assert.equal(
    validateEventScheduleInput({
      eventDate: '2027-01-17',
      startTime: '19:00',
      endTime: '10:00',
      untilDone: true,
    }),
    null,
  );

  assert.equal(
    formatEventTimeLabel({
      eventDate: '2027-01-17',
      startTime: '09:30',
      endTime: '15:00',
      untilDone: false,
    }),
    '09.30 – 15.00 WIB',
  );
  assert.equal(
    formatEventTimeLabel({
      eventDate: '2027-01-17',
      startTime: '09:30',
      endTime: '15:00',
      untilDone: true,
    }),
    '09.30 WIB – Selesai',
  );

  const updated = resolveEventWithSchedule(sampleEvent, {
    eventDate: '2027-02-20',
    startTime: '10:00',
    endTime: '16:30',
    untilDone: false,
  });
  assert.equal(updated.dateLabel, 'Sabtu, 20 Februari 2027');
  assert.equal(updated.timeLabel, '10.00 – 16.30 WIB');
  assert.equal(updated.startIso, '2027-02-20T10:00:00+07:00');
  assert.equal(updated.endIso, '2027-02-20T16:30:00+07:00');

  const untilDoneEvent = resolveEventWithSchedule(sampleEvent, {
    eventDate: '2027-01-17',
    startTime: '11:00',
    endTime: '14:00',
    untilDone: true,
  });
  assert.equal(untilDoneEvent.dateLabel, 'Minggu, 17 Januari 2027');
  assert.equal(untilDoneEvent.timeLabel, '11.00 WIB – Selesai');
  assert.equal(untilDoneEvent.startIso, '2027-01-17T11:00:00+07:00');
  assert.equal(untilDoneEvent.endIso, '2027-01-17T15:00:00+07:00');
});
