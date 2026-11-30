import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type {StoreApp} from '../types';
import {ADMIN_EMAIL, auth, db} from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const STARTER_APPS: StoreApp[] = [
  {
    id: 'app-next-topper',
    name: 'NEXT TOPPER',
    url: '',
    logoUrl: '',
    checkmarkId: 1,
    accentColor: '#0f3d32',
    order: 0,
    createdAt: '2026-11-30T00:00:00.000Z',
  },
  {
    id: 'app-khan-gs',
    name: 'KHAN G S',
    url: '',
    logoUrl: '',
    checkmarkId: 2,
    accentColor: '#0e364f',
    order: 1,
    createdAt: '2026-11-30T00:00:01.000Z',
  },
  {
    id: 'app-vidyakul',
    name: 'VIDYAKUL',
    url: '',
    logoUrl: '',
    checkmarkId: 3,
    accentColor: '#251c5a',
    order: 2,
    createdAt: '2026-11-30T00:00:02.000Z',
  },
  {
    id: 'app-career-w',
    name: 'CAREER W',
    url: '',
    logoUrl: '',
    checkmarkId: 4,
    accentColor: '#4c1423',
    order: 3,
    createdAt: '2026-11-30T00:00:03.000Z',
  },
];

function generateSafeDocId(): string {
  const raw =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `app_${raw.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
}

export function sanitizeAppInput(input: {
  name: string;
  url: string;
  logoUrl: string;
  checkmarkId: number;
  accentColor: string;
}): {
  name: string;
  url: string;
  logoUrl: string;
  checkmarkId: number;
  accentColor: string;
} {
  const name = input.name.trim().slice(0, 60);
  if (!name) {
    throw new Error('App name is required.');
  }

  const rawUrl = input.url.trim().slice(0, 500);
  if (rawUrl && !/^https?:\/\/.+/i.test(rawUrl)) {
    throw new Error('App link must start with http:// or https://.');
  }

  const rawLogo = input.logoUrl.trim();
  if (
    rawLogo &&
    !/^(https?:\/\/|data:image\/(png|jpeg|webp);base64,|\/uploads\/)/i.test(rawLogo)
  ) {
    throw new Error('Logo must be an uploaded image or a valid http(s) URL.');
  }
  if (rawLogo.length > 65000) {
    throw new Error('Logo image data is too large. Please upload a smaller image.');
  }

  const checkmarkId =
    Number.isInteger(input.checkmarkId) && input.checkmarkId >= 1 && input.checkmarkId <= 45
      ? input.checkmarkId
      : 1;

  const accentColor = /^#[0-9a-fA-F]{6}$/.test(input.accentColor.trim())
    ? input.accentColor.trim()
    : '#0f3d32';

  return {
    name,
    url: rawUrl,
    logoUrl: rawLogo,
    checkmarkId,
    accentColor,
  };
}

export async function checkIsAdminUser(uid: string, email: string | null): Promise<boolean> {
  if (email && email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      return false;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeStoreApps(
  onData: (apps: StoreApp[], fromServer: boolean) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const path = 'apps';
  const q = query(collection(db, path), orderBy('order', 'asc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: StoreApp[] = snapshot.docs.map((docSnap, idx) => {
        const data = docSnap.data();
        const createdAtVal =
          data.createdAt && typeof data.createdAt.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : typeof data.createdAt === 'string'
              ? data.createdAt
              : new Date().toISOString();

        return {
          id: docSnap.id,
          name: typeof data.name === 'string' ? data.name : '',
          url: typeof data.url === 'string' ? data.url : '',
          logoUrl: typeof data.logoUrl === 'string' ? data.logoUrl : '',
          checkmarkId: typeof data.checkmarkId === 'number' ? data.checkmarkId : 1,
          accentColor: typeof data.accentColor === 'string' ? data.accentColor : '#0f3d32',
          order: typeof data.order === 'number' ? data.order : idx,
          createdAt: createdAtVal,
        };
      });
      onData(items, !snapshot.metadata.fromCache);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createStoreApp(
  input: {
    name: string;
    url: string;
    logoUrl: string;
    checkmarkId: number;
    accentColor: string;
  },
  nextOrder: number,
): Promise<string> {
  const clean = sanitizeAppInput(input);
  const id = generateSafeDocId();
  const path = `apps/${id}`;
  try {
    await setDoc(doc(db, 'apps', id), {
      ...clean,
      order: Math.max(0, Math.min(100000, Math.floor(nextOrder))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStoreApp(
  id: string,
  input: {
    name: string;
    url: string;
    logoUrl: string;
    checkmarkId: number;
    accentColor: string;
  },
): Promise<void> {
  const clean = sanitizeAppInput(input);
  const path = `apps/${id}`;
  try {
    await updateDoc(doc(db, 'apps', id), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStoreApp(id: string): Promise<void> {
  const path = `apps/${id}`;
  try {
    await deleteDoc(doc(db, 'apps', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function reorderStoreApps(orderedApps: StoreApp[]): Promise<void> {
  const path = 'apps';
  try {
    const batch = writeBatch(db);
    orderedApps.forEach((appItem, idx) => {
      batch.update(doc(db, 'apps', appItem.id), {
        order: idx,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedStarterAppsToFirestore(): Promise<void> {
  const path = 'apps';
  try {
    const batch = writeBatch(db);
    STARTER_APPS.forEach((item, idx) => {
      const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '_');
      batch.set(doc(db, 'apps', safeId), {
        name: item.name,
        url: item.url,
        logoUrl: item.logoUrl,
        checkmarkId: item.checkmarkId,
        accentColor: item.accentColor,
        order: idx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
