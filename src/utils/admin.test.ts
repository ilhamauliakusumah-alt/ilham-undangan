import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGuestShareUrl,
  buildWhatsappInviteMessage,
  buildWishesCsv,
  parseBulkGuestNames,
  shouldOpenAdminFromSearch,
} from './admin';

test('shouldOpenAdminFromSearch detects ?admin=1', () => {
  assert.equal(shouldOpenAdminFromSearch('?admin=1'), true);
  assert.equal(shouldOpenAdminFromSearch('?to=Budi&admin=1'), true);
  assert.equal(shouldOpenAdminFromSearch('?admin=0'), false);
  assert.equal(shouldOpenAdminFromSearch(''), false);
});

test('buildGuestShareUrl strips admin/autostart params and sets ?to=', () => {
  const url = buildGuestShareUrl('https://contoh.id/?admin=1&autostart=1#ucapan', 'Keluarga Budi');
  assert.equal(url, 'https://contoh.id/?to=Keluarga+Budi');
});

test('parseBulkGuestNames trims, skips empty lines, and deduplicates case-insensitively', () => {
  const parsed = parseBulkGuestNames('  Budi Santoso \n\nRaka  Pratama\nbudi santoso\nAlya');
  assert.deepEqual(parsed, ['Budi Santoso', 'Raka Pratama', 'Alya']);
});

test('buildWhatsappInviteMessage includes guest name, date, address, and URL', () => {
  const msg = buildWhatsappInviteMessage({
    guestName: 'Bapak Hendra',
    coupleFullNames: 'Ilham Aulia Kusumah & Nazwa Putri Amelia',
    dateFull: 'Minggu, 17 Januari 2027',
    address: 'Jalan Sangkuriang Barat 3, Cipageran',
    inviteUrl: 'https://contoh.id/?to=Bapak+Hendra',
  });
  assert.ok(msg.includes('Bapak Hendra'));
  assert.ok(msg.includes('Minggu, 17 Januari 2027'));
  assert.ok(msg.includes('https://contoh.id/?to=Bapak+Hendra'));
});

test('buildWishesCsv escapes commas, quotes, and newlines properly', () => {
  const csv = buildWishesCsv([
    {
      id: 'w1',
      name: 'Rizky, Dinda',
      attendance: 'hadir',
      guestCount: 2,
      message: 'Selamat "berbahagia"\nselalu!',
      createdAt: '2026-12-22T10:00:00Z',
    },
  ]);
  const lines = csv.split('\r\n');
  assert.equal(lines[0], 'Nama,Kehadiran,Jumlah Tamu,Ucapan,Waktu Kirim');
  assert.ok(lines[1].startsWith('"Rizky, Dinda",Hadir,2,"Selamat ""berbahagia""'));
});
