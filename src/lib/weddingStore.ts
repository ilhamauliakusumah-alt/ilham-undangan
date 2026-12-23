import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  DEFAULT_EVENT_SCHEDULE,
  type AttendanceStatus,
  type EventScheduleSettings,
  type WishEntry,
} from '../data/wedding';
import { DATE_ISO_PATTERN, TIME_24H_PATTERN } from '../utils/invitation';
import { ADMIN_EMAIL, db, handleFirestoreError, OperationType } from './firebase';

export interface GuestRecord {
  id: string;
  ownerId: string;
  name: string;
  note: string;
  inviteSent: boolean;
  createdAt: string;
  updatedAt: string;
}

const WISHES_PATH = 'wishes';
const GUESTS_PATH = 'guests';
const SETTINGS_COLLECTION = 'settings';
const WEDDING_SETTINGS_DOC_ID = 'wedding';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export function subscribeWishes(
  onData: (entries: WishEntry[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  const q = query(
    collection(db, WISHES_PATH),
    where('attendance', 'in', ['hadir', 'tidak_hadir']),
    limit(100),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: WishEntry[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          name: typeof data.name === 'string' ? data.name : '',
          attendance: data.attendance === 'tidak_hadir' ? 'tidak_hadir' : 'hadir',
          guestCount: typeof data.guestCount === 'number' ? data.guestCount : 0,
          message: typeof data.message === 'string' ? data.message : '',
          createdAt: timestampToIso(data.createdAt),
        };
      });
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, WISHES_PATH);
    },
  );
}

export async function submitWish(input: {
  name: string;
  attendance: AttendanceStatus;
  guestCount: number;
  message: string;
}): Promise<string> {
  const cleanName = input.name.trim().slice(0, 80);
  const cleanMessage = input.message.trim().slice(0, 400);
  const cleanGuestCount =
    input.attendance === 'hadir' ? Math.min(5, Math.max(1, Math.floor(input.guestCount))) : 0;

  try {
    const docRef = await addDoc(collection(db, WISHES_PATH), {
      name: cleanName,
      attendance: input.attendance,
      guestCount: cleanGuestCount,
      message: cleanMessage,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, WISHES_PATH);
  }
}

export async function deleteWish(wishId: string): Promise<void> {
  const path = `${WISHES_PATH}/${wishId}`;
  try {
    await deleteDoc(doc(db, WISHES_PATH, wishId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) {
    return false;
  }
  if (user.email === ADMIN_EMAIL) {
    return true;
  }
  try {
    const marker = await getDoc(doc(db, 'admins', user.uid));
    return marker.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `admins/${user.uid}`);
  }
}

export function subscribeGuests(
  ownerId: string,
  onData: (items: GuestRecord[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  const q = query(
    collection(db, GUESTS_PATH),
    where('ownerId', '==', ownerId),
    limit(200),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: GuestRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: typeof data.ownerId === 'string' ? data.ownerId : ownerId,
          name: typeof data.name === 'string' ? data.name : '',
          note: typeof data.note === 'string' ? data.note : '',
          inviteSent: Boolean(data.inviteSent),
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };
      });
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, GUESTS_PATH);
    },
  );
}

export async function addGuest(ownerId: string, name: string, note = ''): Promise<string> {
  const cleanName = name.replace(/\s+/g, ' ').trim().slice(0, 80);
  const cleanNote = note.trim().slice(0, 120);
  try {
    const docRef = await addDoc(collection(db, GUESTS_PATH), {
      ownerId,
      name: cleanName,
      note: cleanNote,
      inviteSent: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, GUESTS_PATH);
  }
}

export async function updateGuestSentStatus(guestId: string, inviteSent: boolean): Promise<void> {
  const path = `${GUESTS_PATH}/${guestId}`;
  try {
    await updateDoc(doc(db, GUESTS_PATH, guestId), {
      inviteSent,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGuest(guestId: string): Promise<void> {
  const path = `${GUESTS_PATH}/${guestId}`;
  try {
    await deleteDoc(doc(db, GUESTS_PATH, guestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeEventSchedule(
  onData: (settings: EventScheduleSettings) => void,
  onError?: (error: unknown) => void,
): Unsubscribe {
  const settingsRef = doc(db, SETTINGS_COLLECTION, WEDDING_SETTINGS_DOC_ID);
  return onSnapshot(
    settingsRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(DEFAULT_EVENT_SCHEDULE);
        return;
      }
      const data = snapshot.data();
      const eventDate =
        typeof data.eventDate === 'string' && DATE_ISO_PATTERN.test(data.eventDate)
          ? data.eventDate
          : DEFAULT_EVENT_SCHEDULE.eventDate;
      const startTime =
        typeof data.startTime === 'string' && TIME_24H_PATTERN.test(data.startTime)
          ? data.startTime
          : DEFAULT_EVENT_SCHEDULE.startTime;
      const endTime =
        typeof data.endTime === 'string' && TIME_24H_PATTERN.test(data.endTime)
          ? data.endTime
          : DEFAULT_EVENT_SCHEDULE.endTime;
      onData({
        eventDate,
        startTime,
        endTime,
        untilDone: Boolean(data.untilDone),
      });
    },
    (error) => {
      onError?.(error);
      handleFirestoreError(error, OperationType.GET, `${SETTINGS_COLLECTION}/${WEDDING_SETTINGS_DOC_ID}`);
    },
  );
}

export async function saveEventSchedule(settings: EventScheduleSettings): Promise<void> {
  const path = `${SETTINGS_COLLECTION}/${WEDDING_SETTINGS_DOC_ID}`;
  try {
    await setDoc(doc(db, SETTINGS_COLLECTION, WEDDING_SETTINGS_DOC_ID), {
      eventDate: settings.eventDate,
      startTime: settings.startTime,
      endTime: settings.endTime,
      untilDone: settings.untilDone,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
