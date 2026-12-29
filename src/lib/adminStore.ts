import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  startAfter,
  type QueryDocumentSnapshot,
  type DocumentData,
} from 'firebase/firestore';
import { createPlaceholderImage, IS_DEMO_MODE } from './demoMode';
import { auth, db, handleFirestoreError, isFirebaseAdminUser, OperationType } from './firebase';
import { PUBLIC_SETTING_SECTIONS } from '../data/defaults';
import type { AllAdminSettings, AuditLogRecord } from '../types/admin';

export const PAGE_SIZE = 20;

export async function apiRequest<T>(
  url: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers, ...rest } = options;
  const mergedHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((headers as Record<string, string>) || {}),
  };
  if (token) {
    mergedHeaders.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...rest, headers: mergedHeaders });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { error: text || `HTTP ${res.status}` };
  }
  if (!res.ok) {
    const errMsg =
      json && typeof json === 'object' && 'error' in json
        ? String((json as { error: unknown }).error)
        : `Request failed with HTTP ${res.status}`;
    throw new Error(errMsg);
  }
  return json as T;
}

export async function saveSettingToFirestore<K extends keyof AllAdminSettings>(
  sectionId: K,
  value: AllAdminSettings[K],
  updatedBy: string,
): Promise<{ syncedToFirestore: boolean }> {
  if (!isFirebaseAdminUser()) {
    return { syncedToFirestore: false };
  }
  const path = `adminSettings/${sectionId}`;
  try {
    await setDoc(
      doc(db, 'adminSettings', sectionId),
      {
        sectionId,
        isPublic: PUBLIC_SETTING_SECTIONS.has(sectionId),
        data: value,
        updatedBy: updatedBy.slice(0, 128),
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
    return { syncedToFirestore: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadSettingsFromFirestore(): Promise<Partial<AllAdminSettings>> {
  if (IS_DEMO_MODE || !db) return {};
  const path = 'adminSettings';
  try {
    const q = query(collection(db, path), limit(40));
    const snap = await getDocs(q);
    const out: Record<string, unknown> = {};
    snap.forEach((d) => {
      const data = d.data();
      if (data && typeof data.sectionId === 'string' && data.data && typeof data.data === 'object') {
        out[data.sectionId] = data.data;
      }
    });
    return out as Partial<AllAdminSettings>;
  } catch {
    // Public/unauthenticated sessions only receive public docs or gracefully use defaults
    return {};
  }
}

export async function syncAdminBcryptHashToFirestore(
  username: string,
  passwordHash: string,
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !isFirebaseAdminUser()) return false;
  const path = `admins/${user.uid}`;
  try {
    await setDoc(
      doc(db, 'admins', user.uid),
      {
        username: username.slice(0, 64),
        email: (user.email || '').slice(0, 180),
        passwordHash: passwordHash.slice(0, 128),
        role: 'superadmin',
        createdAt: new Date().toISOString(),
      },
      { merge: true },
    );
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveGenericRecordToFirestore(
  collectionName: string,
  id: string,
  record: {
    title?: string;
    category?: string;
    status?: string;
    payload?: Record<string, unknown>;
    createdAt: string;
  },
): Promise<boolean> {
  if (!isFirebaseAdminUser()) return false;
  const path = `${collectionName}/${id}`;
  try {
    await setDoc(
      doc(db, collectionName, id),
      {
        ...(record.title !== undefined ? { title: record.title.slice(0, 200) } : {}),
        ...(record.category !== undefined ? { category: record.category.slice(0, 80) } : {}),
        ...(record.status !== undefined ? { status: record.status.slice(0, 64) } : {}),
        ...(record.payload !== undefined ? { payload: record.payload } : {}),
        createdAt: record.createdAt,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/** Deletes a single explicitly selected Admin document — never collections or bulk clears. */
export async function deleteDocFromFirestore(collectionName: string, id: string): Promise<boolean> {
  if (!isFirebaseAdminUser()) return false;
  const path = `${collectionName}/${id}`;
  try {
    await deleteDoc(doc(db, collectionName, id));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function writeAuditLogToFirestore(entry: AuditLogRecord): Promise<boolean> {
  if (!isFirebaseAdminUser()) return false;
  const path = `auditLogs/${entry.id}`;
  try {
    await setDoc(
      doc(db, 'auditLogs', entry.id),
      {
        actor: entry.actor.slice(0, 128),
        action: entry.action.slice(0, 128),
        target: entry.target.slice(0, 160),
        oldValue: (entry.oldValue || '').slice(0, 600),
        newValue: (entry.newValue || '').slice(0, 600),
        ip: (entry.ip || 'web').slice(0, 64),
        createdAt: entry.createdAt,
      },
      { merge: true },
    );
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveApiConfigToFirestore(entry: {
  provider: string;
  configured: boolean;
  status: string;
  encryptedEnvelope?: string;
  maskedPreview?: string;
  lastMessage?: string;
  updatedAt: string;
}): Promise<boolean> {
  if (!isFirebaseAdminUser()) return false;
  const path = `apiConfigurations/${entry.provider}`;
  try {
    await setDoc(
      doc(db, 'apiConfigurations', entry.provider),
      {
        provider: entry.provider,
        configured: Boolean(entry.configured),
        status: entry.status,
        encryptedPayload: (entry.encryptedEnvelope || '').slice(0, 4000),
        maskedPreview: (entry.maskedPreview || '').slice(0, 200),
        lastMessage: (entry.lastMessage || '').slice(0, 400),
        updatedAt: entry.updatedAt,
      },
      { merge: true },
    );
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadApiConfigsFromFirestore(): Promise<
  Array<{
    provider: string;
    configured: boolean;
    status: string;
    encryptedPayload?: string;
    maskedPreview?: string;
    lastMessage?: string;
    updatedAt: string;
  }>
> {
  if (!isFirebaseAdminUser()) return [];
  try {
    const q = query(collection(db, 'apiConfigurations'), limit(12));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as {
      provider: string;
      configured: boolean;
      status: string;
      encryptedPayload?: string;
      maskedPreview?: string;
      lastMessage?: string;
      updatedAt: string;
    });
  } catch {
    return [];
  }
}

export async function fetchPaginatedCollection(
  collectionName: string,
  cursor?: QueryDocumentSnapshot<DocumentData> | null,
): Promise<{ docs: Array<Record<string, unknown> & { id: string }>; lastDoc: QueryDocumentSnapshot<DocumentData> | null; hasMore: boolean }> {
  if (IS_DEMO_MODE || !db) {
    return { docs: [], lastDoc: null, hasMore: false };
  }
  const constraints = cursor
    ? [orderBy('createdAt', 'desc'), startAfter(cursor), limit(PAGE_SIZE)]
    : [orderBy('createdAt', 'desc'), limit(PAGE_SIZE)];
  try {
    const q = query(collection(db, collectionName), ...constraints);
    const snap = await getDocs(q);
    const docs = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
    const lastDoc = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    return { docs, lastDoc, hasMore: snap.docs.length === PAGE_SIZE };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function uploadImageToCloudinary(
  file: File,
  adminToken: string | null,
): Promise<string> {
  if (IS_DEMO_MODE || adminToken === 'demo-admin-session') {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : createPlaceholderImage(file.name));
      reader.onerror = () => resolve(createPlaceholderImage(file.name));
      reader.readAsDataURL(file);
    });
  }
  if (!adminToken) {
    throw new Error('Admin session required to sign Cloudinary uploads.');
  }
  const signed = await apiRequest<{
    cloudName: string;
    apiKey: string;
    timestamp: number;
    folder: string;
    signature: string;
  }>('/api/admin/cloudinary/sign', {
    method: 'POST',
    token: adminToken,
  });

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', signed.apiKey);
  form.append('timestamp', String(signed.timestamp));
  form.append('folder', signed.folder);
  form.append('signature', signed.signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/image/upload`, {
    method: 'POST',
    body: form,
  });
  const data = (await res.json()) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !data.secure_url) {
    throw new Error(data.error?.message || `Cloudinary upload failed (HTTP ${res.status}).`);
  }
  return data.secure_url;
}

export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) {
    const blob = new Blob(['No records to export\n'], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, filename);
    return;
  }
  const headers = Array.from(
    rows.reduce((set, r) => {
      Object.keys(r).forEach((k) => set.add(k));
      return set;
    }, new Set<string>()),
  );
  const escape = (val: unknown) => {
    const s = val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
}

export function downloadJson(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
  triggerDownload(blob, filename);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
