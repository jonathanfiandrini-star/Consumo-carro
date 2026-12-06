import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { FuelType, TankRecord } from '../types/fuel';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrors';

const ALLOWED_FUELS: FuelType[] = [
  'Etanol',
  'Gasolina comum',
  'Gasolina aditivada',
  'Diesel',
  'GNV',
];

function sanitizeId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || `r${Date.now()}`;
}

function sanitizeDate(raw: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? raw
    : new Date().toISOString().slice(0, 10);
}

function sanitizeFuel(raw: string): FuelType {
  return ALLOWED_FUELS.includes(raw as FuelType)
    ? (raw as FuelType)
    : 'Gasolina comum';
}

function buildFirestorePayload(record: TankRecord, ownerId: string) {
  const base = {
    ownerId,
    type: record.type,
    date: sanitizeDate(record.date),
    time: (record.time || '').slice(0, 5),
    createdAt: serverTimestamp(),
  };

  if (record.type === 'fuel') {
    const price = Number(record.price) > 0 ? Number(record.price) : 0.01;
    const total = Number(record.total) > 0 ? Number(record.total) : 0.01;
    const liters =
      Number(record.liters) > 0 ? Number(record.liters) : total / price;
    const odo = Number(record.odo) > 0 ? Math.round(Number(record.odo)) : 1;
    return {
      ...base,
      fuel: sanitizeFuel(String(record.fuel)),
      price,
      total,
      liters,
      odo,
      full: Boolean(record.full ?? true),
      station: (record.station || '').trim().slice(0, 100),
    };
  }

  if (record.type === 'rem') {
    return {
      ...base,
      title: (record.title || 'Lembrete').trim().slice(0, 120) || 'Lembrete',
      odo: Math.max(0, Math.round(Number(record.odo) || 0)),
    };
  }

  // exp or inc
  const fallbackTitle = record.type === 'exp' ? 'Despesa' : 'Receita';
  return {
    ...base,
    title:
      (record.title || fallbackTitle).trim().slice(0, 120) || fallbackTitle,
    total: Number(record.total) > 0 ? Number(record.total) : 0.01,
  };
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const displayName = (user.displayName || '').slice(0, 120);
  const photoURL = (user.photoURL || '').slice(0, 500);
  const email = (user.email || '').slice(0, 254);

  if (!snap.exists()) {
    try {
      await setDoc(userRef, {
        ownerId: user.uid,
        email,
        displayName,
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  const existing = snap.data();
  if (
    existing?.displayName !== displayName ||
    existing?.photoURL !== photoURL
  ) {
    try {
      await updateDoc(userRef, {
        displayName,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export function subscribeUserRecords(
  uid: string,
  onData: (records: TankRecord[]) => void,
  onError: (error: Error) => void
): () => void {
  const path = `users/${uid}/records`;
  const q = query(
    collection(db, 'users', uid, 'records'),
    where('ownerId', '==', uid),
    limit(500)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: TankRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const type = data.type as TankRecord['type'];
        if (type === 'fuel') {
          return {
            id: d.id,
            type: 'fuel',
            date: String(data.date || ''),
            time: String(data.time || ''),
            fuel: String(data.fuel || 'Gasolina comum'),
            price: Number(data.price || 0),
            total: Number(data.total || 0),
            liters: Number(data.liters || 0),
            odo: Number(data.odo || 0),
            full: Boolean(data.full ?? true),
            station: String(data.station || ''),
          };
        }
        if (type === 'rem') {
          return {
            id: d.id,
            type: 'rem',
            date: String(data.date || ''),
            time: String(data.time || ''),
            title: String(data.title || 'Lembrete'),
            odo: Number(data.odo || 0),
          };
        }
        return {
          id: d.id,
          type: type === 'inc' ? 'inc' : 'exp',
          date: String(data.date || ''),
          time: String(data.time || ''),
          title: String(data.title || ''),
          total: Number(data.total || 0),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(
          wrapped instanceof Error ? wrapped : new Error(String(wrapped))
        );
      }
    }
  );
}

export async function saveRecordsToCloud(
  uid: string,
  records: TankRecord[]
): Promise<void> {
  if (records.length === 0) return;

  const basePath = `users/${uid}/records`;
  // Chunk batches in groups of 400 to stay safely below Firestore's 500-op batch limit
  for (let i = 0; i < records.length; i += 400) {
    const chunk = records.slice(i, i + 400);
    const batch = writeBatch(db);
    chunk.forEach((rec) => {
      const safeId = sanitizeId(rec.id);
      const ref = doc(db, 'users', uid, 'records', safeId);
      batch.set(ref, buildFirestorePayload(rec, uid));
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, basePath);
    }
  }
}

export async function deleteRecordFromCloud(
  uid: string,
  recordId: string
): Promise<void> {
  const safeId = sanitizeId(recordId);
  const path = `users/${uid}/records/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'records', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
