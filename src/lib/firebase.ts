import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, getDocFromServer, getFirestore, setDoc } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  KycRecord,
  OrderRecord,
  UserRecord,
  UserReportRecord,
  WithdrawalRecord,
} from '../types/admin';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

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
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testFirestoreConnection(): Promise<{ ok: boolean; error?: string }> {
  if (connectionTested) return { ok: true };
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline')) {
      return { ok: false, error: 'Firestore client is offline. Check Firebase configuration.' };
    }
    return { ok: true };
  }
}

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function registerUserWithEmail(email: string, password: string, displayName: string) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() });
  }
  return cred;
}

export async function loginUserWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export async function resetUserPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function saveUserProfileToFirestore(uid: string, user: UserRecord): Promise<boolean> {
  try {
    const safeCoins = Math.min(150, Math.max(0, Number(user.coins) || 0));
    const safeBonus = Math.min(150, Math.max(0, Number(user.bonusCoins) || 0));
    await setDoc(doc(db, 'users', uid), {
      displayName: user.displayName.slice(0, 120),
      username: user.username.slice(0, 64),
      gender: user.gender,
      status: 'Active',
      membership: 'Free',
      coins: safeCoins,
      bonusCoins: safeBonus,
      warnings: 0,
      isAgent: false,
      isHost: false,
      isDeleted: false,
      role: 'user',
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
    return true;
  } catch {
    return false;
  }
}

export async function saveUserPrivateDetailsToFirestore(
  uid: string,
  details: Partial<Pick<UserRecord, 'phone' | 'address' | 'bio' | 'avatarUrl' | 'coverUrl' | 'bankInfo' | 'payoutMethods'>>,
): Promise<boolean> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return false;
  try {
    await setDoc(
      doc(db, 'users', uid, 'private', 'profile'),
      {
        ...details,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
    return true;
  } catch {
    return false;
  }
}

export async function loadUserProfileFromFirestore(uid: string): Promise<UserRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data() as Record<string, unknown>;
    let priv: Record<string, unknown> = {};
    try {
      const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'profile'));
      if (privSnap.exists()) priv = privSnap.data() as Record<string, unknown>;
    } catch {
      // Optional private profile doc
    }
    const currentEmail = auth.currentUser?.email || '';
    return {
      id: uid,
      displayName: String(d.displayName || 'SKP Member'),
      username: String(d.username || uid.slice(0, 8)),
      email: currentEmail,
      phone: String(priv.phone || ''),
      address: typeof priv.address === 'string' ? priv.address : undefined,
      bio: typeof priv.bio === 'string' ? priv.bio : undefined,
      avatarUrl: typeof priv.avatarUrl === 'string' ? priv.avatarUrl : undefined,
      coverUrl: typeof priv.coverUrl === 'string' ? priv.coverUrl : undefined,
      bankInfo: priv.bankInfo as UserRecord['bankInfo'],
      payoutMethods: priv.payoutMethods as UserRecord['payoutMethods'],
      gender: d.gender === 'Female' ? 'Female' : d.gender === 'Male' ? 'Male' : 'Other',
      status: (d.status as UserRecord['status']) || 'Active',
      membership: (d.membership as UserRecord['membership']) || 'Free',
      coins: Number(d.coins) || 0,
      bonusCoins: Number(d.bonusCoins) || 0,
      warnings: Number(d.warnings) || 0,
      isAgent: Boolean(d.isAgent),
      isHost: Boolean(d.isHost),
      isDeleted: Boolean(d.isDeleted),
      role: (d.role as UserRecord['role']) || 'user',
      createdAt: String(d.createdAt || new Date().toISOString()),
      updatedAt: String(d.updatedAt || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

export async function syncOrderToFirestore(order: OrderRecord): Promise<{ ok: boolean; error?: string }> {
  if (!auth.currentUser) return { ok: false, error: 'not-signed-in' };
  try {
    await setDoc(doc(db, 'orders', order.id), {
      userId: order.userId,
      userName: order.userName,
      productId: order.productId || '',
      productName: order.productName,
      productImage: order.productImage || '',
      quantity: order.quantity,
      unitPrice: order.unitPrice || 0,
      subtotal: order.subtotal || 0,
      deliveryCharge: order.deliveryCharge || 0,
      total: order.total,
      paymentMethod: order.paymentMethod,
      paymentRef: order.paymentRef || '',
      customerName: order.customerName || order.userName,
      customerPhone: order.customerPhone || '',
      deliveryAddress: order.deliveryAddress || '',
      status: order.status,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Order sync failed' };
  }
}

export async function syncKycToFirestore(kyc: KycRecord): Promise<{ ok: boolean; error?: string }> {
  if (!auth.currentUser) return { ok: false, error: 'not-signed-in' };
  try {
    await setDoc(doc(db, 'kycRequests', kyc.id), {
      userId: kyc.userId,
      userName: kyc.userName,
      documentType: kyc.documentType,
      documentNumber: kyc.documentNumber,
      frontUrl: kyc.frontUrl,
      backUrl: kyc.backUrl,
      status: 'Pending',
      reason: kyc.reason || '',
      createdAt: kyc.createdAt,
      updatedAt: kyc.updatedAt,
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'KYC sync failed' };
  }
}

export async function syncWithdrawalToFirestore(w: WithdrawalRecord): Promise<{ ok: boolean; error?: string }> {
  if (!auth.currentUser) return { ok: false, error: 'not-signed-in' };
  try {
    await setDoc(doc(db, 'withdrawals', w.id), {
      userId: w.userId,
      userName: w.userName,
      method: w.method,
      accountNumber: w.accountNumber,
      amount: w.amount,
      fee: w.fee,
      coins: w.coins,
      status: 'Pending',
      adminNote: w.adminNote || '',
      createdAt: w.createdAt,
      updatedAt: w.updatedAt,
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Withdrawal sync failed' };
  }
}

export async function syncReportToFirestore(r: UserReportRecord): Promise<{ ok: boolean; error?: string }> {
  if (!auth.currentUser) return { ok: false, error: 'not-signed-in' };
  try {
    await setDoc(doc(db, 'userReports', r.id), {
      reporterName: r.reporterName,
      targetUserId: r.targetUserId,
      targetName: r.targetName,
      category: r.category,
      reason: r.reason,
      status: 'Pending',
      createdAt: r.createdAt,
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Report sync failed' };
  }
}

export async function signOutFirebase() {
  return signOut(auth);
}

export function isFirebaseAdminUser(): boolean {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  return user.email === 'srmgroup6126@gmail.com';
}
