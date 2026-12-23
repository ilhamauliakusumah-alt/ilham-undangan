export interface WeddingEvent {
  id: string;
  order: string;
  title: string;
  dateLabel: string;
  timeLabel: string;
  startIso: string;
  endIso: string;
  venueName: string;
  address: string;
  city: string;
  mapsQuery: string;
}

export interface CoupleProfile {
  roleLabel: string;
  fullName: string;
  shortName: string;
  childOrder: string;
  parentsLabel: string;
}

export interface GiftAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export type AttendanceStatus = 'hadir' | 'tidak_hadir';

export interface WishEntry {
  id: string;
  name: string;
  attendance: AttendanceStatus;
  guestCount: number;
  message: string;
  createdAt: string;
}

export interface EventScheduleSettings {
  eventDate: string;
  startTime: string;
  endTime: string;
  untilDone: boolean;
}

export const DEFAULT_EVENT_SCHEDULE: EventScheduleSettings = {
  eventDate: '2027-01-17',
  startTime: '08:00',
  endTime: '14:00',
  untilDone: false,
};

export const WEDDING_DATA = {
  coupleTitle: 'Ilham & Nazwa',
  fullCoupleNames: 'Ilham Aulia Kusumah & Nazwa Putri Amelia',
  monogram: 'I & N',
  dateShort: 'Minggu · 17 Januari 2027',
  dateFull: 'Minggu, 17 Januari 2027',
  cityLabel: 'Cimahi Utara, Jawa Barat',
  venueShort: 'Cipageran, Cimahi Utara',
  targetDateIso: '2027-01-17T08:00:00+07:00',
  quote: {
    text: 'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang.',
    source: 'QS. Ar-Rum: 21',
  },
  greeting:
    'Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud menyelenggarakan acara pernikahan kami dan mengundang Bapak/Ibu/Saudara/i untuk berkenan hadir memberikan doa restu.',
  groom: {
    roleLabel: 'Mempelai Pria',
    fullName: 'Ilham Aulia Kusumah',
    shortName: 'Ilham',
    childOrder: 'Putra dari',
    parentsLabel: 'Bapak Hidayat & Ibu Yulia Erlianie',
  } satisfies CoupleProfile,
  bride: {
    roleLabel: 'Mempelai Wanita',
    fullName: 'Nazwa Putri Amelia',
    shortName: 'Nazwa',
    childOrder: 'Putri dari',
    parentsLabel: 'Bapak Rohmana (Alm.) & Ibu Wiwin Yulianti',
  } satisfies CoupleProfile,
  events: [
    {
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
      mapsQuery: 'Jalan Sangkuriang Barat 3, Kp Babakan Anggaraja, Cipageran, Cimahi Utara',
    },
  ] satisfies WeddingEvent[],
  giftAccounts: [
    {
      id: 'bca-nazwa',
      bankName: 'Bank BCA',
      accountNumber: '1393887072',
      accountHolder: 'Nazwa Putri Amelia',
    },
  ] satisfies GiftAccount[],
  whatsappNumber: '6281234567890',
  giftProofWhatsappNumber: '6282246736493',
  music: {
    src: '/assets/aistudio/Avenged_Sevenfold___A_Little_Piece_of_Heaven___Powerful_Orchestra_Symphony_7ce961ea.mp3',
    title: 'A Little Piece of Heaven (Orchestra)',
  },
};
