import type { WishEntry } from '../data/wedding';
import { buildPersonalizedInviteUrl } from './invitation';

export function shouldOpenAdminFromSearch(search: string): boolean {
  if (!search) {
    return false;
  }
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  return params.get('admin') === '1';
}

export function buildGuestShareUrl(currentHref: string, guestName: string): string {
  const baseUrl = new URL(currentHref);
  baseUrl.searchParams.delete('admin');
  baseUrl.searchParams.delete('autostart');
  baseUrl.hash = '';
  return buildPersonalizedInviteUrl(baseUrl.toString(), guestName);
}

export function parseBulkGuestNames(rawText: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const line of rawText.split(/\r?\n/)) {
    const cleaned = line.replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!cleaned) {
      continue;
    }
    const key = cleaned.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(cleaned);
  }
  return result;
}

export function buildWhatsappInviteMessage(params: {
  guestName: string;
  coupleFullNames: string;
  dateFull: string;
  address: string;
  inviteUrl: string;
}): string {
  return [
    `Assalamu'alaikum Warahmatullahi Wabarakatuh`,
    ``,
    `Kepada Yth. ${params.guestName},`,
    ``,
    `Tanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara *Intimate Wedding* kami:`,
    ``,
    `*${params.coupleFullNames}*`,
    `${params.dateFull}`,
    `${params.address}`,
    ``,
    `Tautan undangan digital:`,
    params.inviteUrl,
    ``,
    `Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.`,
    ``,
    `Wassalamu'alaikum Warahmatullahi Wabarakatuh`,
  ].join('\n');
}

export function buildWhatsappShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

function escapeCsvCell(value: string | number): string {
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildWishesCsv(entries: WishEntry[]): string {
  const header = ['Nama', 'Kehadiran', 'Jumlah Tamu', 'Ucapan', 'Waktu Kirim'];
  const rows = entries.map((entry) => [
    escapeCsvCell(entry.name),
    escapeCsvCell(entry.attendance === 'hadir' ? 'Hadir' : 'Berhalangan'),
    escapeCsvCell(entry.guestCount),
    escapeCsvCell(entry.message),
    escapeCsvCell(entry.createdAt),
  ]);
  return [header.join(','), ...rows.map((row) => row.join(','))].join('\r\n');
}
