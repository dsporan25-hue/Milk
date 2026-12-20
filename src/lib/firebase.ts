import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AccountingTransaction,
  CurrencyCode,
  GroupAccount,
  LanguageCode,
  PersonalAccount,
  ThemeMode,
  UserProfile,
} from '../types';
import {
  getAllPendingForSync,
  putGroupAccount,
  putGroupTransaction,
  putPersonalAccount,
  putPersonalTransaction,
  removePendingDelete,
} from './localDb';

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

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let initError: string | null = null;

let persistencePromise: Promise<void> = Promise.resolve();

try {
  if (!firebaseConfig?.apiKey || !firebaseConfig?.projectId || !firebaseConfig?.firestoreDatabaseId) {
    initError = 'Firebase configuration is missing or incomplete.';
  } else {
    app = initializeApp(firebaseConfig);
    dbInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    authInstance = getAuth(app);
    persistencePromise = setPersistence(authInstance, browserLocalPersistence).catch(() => {
      // Non-fatal fallback in restricted WebViews
    });
  }
} catch (err) {
  initError = err instanceof Error ? err.message : 'Unable to initialize Firebase.';
  console.error('[MilkKhata] Firebase init error:', initError);
}

export const db = dbInstance;
export const auth = authInstance;
export const FIREBASE_CONFIGURED = Boolean(app && dbInstance && authInstance);
export const FIREBASE_INIT_ERROR = initError;
export const FIREBASE_PROJECT_ID = firebaseConfig?.projectId || '';
export const FIREBASE_AUTH_DOMAIN = firebaseConfig?.authDomain || '';
export const FIREBASE_DATABASE_ID = firebaseConfig?.firestoreDatabaseId || '';

export function getRuntimeOriginInfo(): {
  hostname: string;
  origin: string;
  isAndroidWebView: boolean;
} {
  if (typeof window === 'undefined') {
    return { hostname: '', origin: '', isAndroidWebView: false };
  }
  return {
    hostname: window.location.hostname || '',
    origin: window.location.origin || '',
    isAndroidWebView: Boolean(
      (window as unknown as { MilkKhataBridge?: unknown }).MilkKhataBridge ||
        window.location.hostname === 'appassets.androidplatform.net'
    ),
  };
}

export function isUnauthorizedDomainError(error: unknown): boolean {
  const raw = error instanceof Error ? error.message : String(error);
  return raw.includes('unauthorized-domain');
}

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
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

export function formatAuthError(error: unknown, lang: LanguageCode): string {
  const raw = error instanceof Error ? error.message : String(error);
  const isBn = lang === 'bn';
  if (raw.includes('popup-closed-by-user')) {
    return isBn ? 'গুগল সাইন-ইন উইন্ডো বন্ধ করা হয়েছে।' : 'Google Sign-In was cancelled.';
  }
  if (raw.includes('popup-blocked')) {
    return isBn
      ? 'ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।'
      : 'Sign-in popup was blocked by the browser. Please allow popups and try again.';
  }
  if (raw.includes('network-request-failed') || raw.toLowerCase().includes('offline')) {
    return isBn
      ? 'ইন্টারনেট সংযোগ পাওয়া যায়নি। নেটওয়ার্ক চেক করে আবার চেষ্টা করুন।'
      : 'Network error. Please check your internet connection and try again.';
  }
  if (raw.includes('unauthorized-domain')) {
    const { hostname } = getRuntimeOriginInfo();
    const hostNote = hostname ? ` (${hostname})` : '';
    return isBn
      ? `এই ডোমেইনটি${hostNote} Firebase Console → Authentication → Settings → Authorized domains-এ অনুমোদিত নয়।`
      : `This domain${hostNote} is not authorized in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (raw.includes('operation-not-allowed')) {
    return isBn
      ? 'Firebase Console → Authentication → Sign-in method-এ Google প্রোভাইডার চালু নেই।'
      : 'Google Sign-In provider is not enabled in Firebase Console → Authentication → Sign-in method.';
  }
  if (raw.includes('configuration-not-found')) {
    return isBn
      ? 'এই Firebase প্রজেক্টে Authentication এখনো চালু করা হয়নি।'
      : 'Firebase Authentication is not initialized yet for this project.';
  }
  if (raw.includes('app-not-authorized') || raw.includes('invalid-api-key')) {
    return isBn
      ? 'Firebase API কনফিগারেশন অনুমোদিত নয়। প্রজেক্ট সেটিংস যাচাই করুন।'
      : 'Firebase API configuration is not authorized for this app. Verify project settings.';
  }
  if (raw.includes('disallowed_useragent')) {
    return isBn
      ? 'Google নিরাপত্তার কারণে এই পুরনো WebView-এ লগইন ব্লক করেছে। Chrome ব্রাউজার অথবা নতুন APK ব্যবহার করুন।'
      : 'Google blocked sign-in inside this embedded WebView (disallowed_useragent). Please open in Chrome or install the latest APK.';
  }
  if (raw.includes('operation-not-supported-in-this-environment')) {
    return isBn
      ? 'এই ওয়েবভিউতে পপ-আপ লগইন সমর্থিত নয়। Chrome ব্রাউজার ব্যবহার করুন।'
      : 'Google popup sign-in is not supported in this embedded browser. Please open in Chrome.';
  }
  if (raw.includes('cancelled-popup-request')) {
    return isBn ? 'আগের চেষ্টা বাতিল হয়েছে। আবার ক্লিক করুন।' : 'Previous sign-in attempt was cancelled. Try again.';
  }
  return isBn ? `সাইন-ইন সমস্যা: ${raw.slice(0, 140)}` : `Sign-in failed: ${raw.slice(0, 140)}`;
}

// Mandatory startup connectivity check
export async function testConnection(): Promise<boolean> {
  if (!db) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  if (!auth) {
    throw new Error(FIREBASE_INIT_ERROR || 'Firebase Authentication is not configured.');
  }
  await persistencePromise;
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function logoutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export async function getIdToken(): Promise<string> {
  const user = auth?.currentUser;
  if (!user) throw new Error('Please sign in with Google first.');
  return user.getIdToken();
}

// ---- Validation Helpers Matching firebase-blueprint.json ----
const ID_SAFE = /^[a-zA-Z0-9_-]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function safeStr(val: string | undefined | null, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function validId(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return clean && ID_SAFE.test(clean) ? clean : `id_${Date.now()}`;
}

function validDate(raw: string): string {
  return DATE_RE.test(raw) ? raw : new Date().toISOString().slice(0, 10);
}

// ---- User Profile ----
export async function syncUserProfileToCloud(
  user: User,
  prefs: { language: LanguageCode; theme: ThemeMode; currency: CurrencyCode }
): Promise<UserProfile> {
  const nowMs = Date.now();
  const base: UserProfile = {
    uid: user.uid,
    name: safeStr(user.displayName || user.email?.split('@')[0] || 'Milk Khata User', 120) || 'User',
    email: safeStr(user.email || '', 180),
    photoUrl: safeStr(user.photoURL || '', 500),
    language: prefs.language,
    theme: prefs.theme,
    currency: prefs.currency,
    createdAt: nowMs,
    updatedAt: nowMs,
  };

  if (!db || !user.emailVerified) return base;
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        name: base.name,
        photoUrl: base.photoUrl,
        language: base.language,
        theme: base.theme,
        currency: base.currency,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: user.uid,
        name: base.name,
        email: base.email,
        photoUrl: base.photoUrl,
        language: base.language,
        theme: base.theme,
        currency: base.currency,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return base;
}

export async function updateCloudProfilePrefs(
  uid: string,
  name: string,
  photoUrl: string,
  language: LanguageCode,
  theme: ThemeMode,
  currency: CurrencyCode
): Promise<void> {
  if (!db) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: safeStr(name, 120) || 'User',
      photoUrl: safeStr(photoUrl, 500),
      language,
      theme,
      currency,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- Personal Accounts Cloud CRUD ----
export async function upsertPersonalAccountCloud(account: PersonalAccount, isNew?: boolean): Promise<void> {
  if (!db) throw new Error('Offline');
  const currentUid = auth?.currentUser?.uid || account.ownerUid;
  const id = validId(account.accountId);
  const path = `personal_accounts/${id}`;
  try {
    const ref = doc(db, 'personal_accounts', id);
    const payload: Record<string, unknown> = {
      customerName: safeStr(account.customerName, 140) || 'Customer',
      phone: safeStr(account.phone, 32),
      address: safeStr(account.address, 240),
      note: safeStr(account.note, 500),
      updatedAt: serverTimestamp(),
    };
    if (typeof account.defaultRate === 'number' && Number.isFinite(account.defaultRate) && account.defaultRate >= 0) {
      payload.defaultRate = Math.min(account.defaultRate, 100000);
    }
    if (isNew === true) {
      await setDoc(ref, {
        accountId: id,
        ownerUid: currentUid,
        ...payload,
        createdAt: serverTimestamp(),
      });
      return;
    }
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        accountId: id,
        ownerUid: currentUid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew === true ? OperationType.CREATE : OperationType.WRITE, path);
  }
}

export async function deletePersonalAccountCloud(accountId: string): Promise<void> {
  if (!db) throw new Error('Offline');
  const id = validId(accountId);
  const path = `personal_accounts/${id}`;
  try {
    await deleteDoc(doc(db, 'personal_accounts', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPersonalAccountsCloud(ownerUid: string): Promise<PersonalAccount[]> {
  if (!db) return [];
  const path = 'personal_accounts';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', ownerUid), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const r = d.data();
      return {
        accountId: String(r.accountId || d.id),
        ownerUid: String(r.ownerUid || ownerUid),
        customerName: String(r.customerName || 'Customer'),
        phone: String(r.phone || ''),
        address: String(r.address || ''),
        note: String(r.note || ''),
        defaultRate: typeof r.defaultRate === 'number' ? r.defaultRate : undefined,
        createdAt: r.createdAt?.toMillis?.() || Date.now(),
        updatedAt: r.updatedAt?.toMillis?.() || Date.now(),
        syncState: 'synced' as const,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---- Personal Transactions Cloud CRUD ----
export async function upsertPersonalTransactionCloud(tx: AccountingTransaction, isNew?: boolean): Promise<void> {
  if (!db) throw new Error('Offline');
  const currentUid = auth?.currentUser?.uid || tx.ownerUid;
  const id = validId(tx.transactionId);
  const path = `personal_transactions/${id}`;
  const amount = Number(tx.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) {
    throw new Error('Transaction amount must be a positive number.');
  }
  try {
    const ref = doc(db, 'personal_transactions', id);
    const payload: Record<string, unknown> = {
      type: tx.type,
      amount: Math.round(amount * 100) / 100,
      description: safeStr(tx.description, 500),
      transactionDate: validDate(tx.transactionDate),
      updatedAt: serverTimestamp(),
    };
    if (
      typeof tx.quantityLiters === 'number' &&
      Number.isFinite(tx.quantityLiters) &&
      tx.quantityLiters >= 0 &&
      tx.quantityLiters <= 100000
    ) {
      payload.quantityLiters = tx.quantityLiters;
    }
    if (
      typeof tx.ratePerLiter === 'number' &&
      Number.isFinite(tx.ratePerLiter) &&
      tx.ratePerLiter >= 0 &&
      tx.ratePerLiter <= 100000
    ) {
      payload.ratePerLiter = tx.ratePerLiter;
    }
    if (isNew === true) {
      await setDoc(ref, {
        transactionId: id,
        ownerUid: currentUid,
        accountId: validId(tx.accountId),
        ...payload,
        createdAt: serverTimestamp(),
      });
      return;
    }
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        transactionId: id,
        ownerUid: currentUid,
        accountId: validId(tx.accountId),
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew === true ? OperationType.CREATE : OperationType.WRITE, path);
  }
}

export async function deletePersonalTransactionCloud(transactionId: string): Promise<void> {
  if (!db) throw new Error('Offline');
  const id = validId(transactionId);
  const path = `personal_transactions/${id}`;
  try {
    await deleteDoc(doc(db, 'personal_transactions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPersonalTransactionsCloud(ownerUid: string): Promise<AccountingTransaction[]> {
  if (!db) return [];
  const path = 'personal_transactions';
  try {
    const q = query(collection(db, path), where('ownerUid', '==', ownerUid), limit(500));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const r = d.data();
      return {
        transactionId: String(r.transactionId || d.id),
        ownerUid: String(r.ownerUid || ownerUid),
        accountId: String(r.accountId || ''),
        type: r.type,
        amount: Number(r.amount || 0),
        quantityLiters: typeof r.quantityLiters === 'number' ? r.quantityLiters : undefined,
        ratePerLiter: typeof r.ratePerLiter === 'number' ? r.ratePerLiter : undefined,
        description: String(r.description || ''),
        transactionDate: String(r.transactionDate || validDate('')),
        createdAt: r.createdAt?.toMillis?.() || Date.now(),
        updatedAt: r.updatedAt?.toMillis?.() || Date.now(),
        syncState: 'synced' as const,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---- Sync Pending Offline Queue ----
export async function syncPendingToCloud(ownerUid: string): Promise<{ syncedCount: number; failedCount: number }> {
  if (!db || !auth?.currentUser || auth.currentUser.uid !== ownerUid) {
    return { syncedCount: 0, failedCount: 0 };
  }
  const pending = await getAllPendingForSync(ownerUid);
  let syncedCount = 0;
  let failedCount = 0;

  // 1. Personal accounts first (referential integrity for transactions)
  for (const acc of pending.personalAccounts) {
    try {
      await upsertPersonalAccountCloud(acc);
      await putPersonalAccount({ ...acc, syncState: 'synced' });
      syncedCount++;
    } catch {
      failedCount++;
    }
  }

  // 2. Personal transactions
  for (const tx of pending.personalTransactions) {
    try {
      await upsertPersonalTransactionCloud(tx);
      await putPersonalTransaction({ ...tx, syncState: 'synced' });
      syncedCount++;
    } catch {
      failedCount++;
    }
  }

  // 3. Pending deletes
  for (const del of pending.pendingDeletes) {
    try {
      if (del.collection === 'personal_accounts') {
        await deletePersonalAccountCloud(del.id);
      } else if (del.collection === 'personal_transactions') {
        await deletePersonalTransactionCloud(del.id);
      }
      await removePendingDelete(del.id);
      syncedCount++;
    } catch {
      failedCount++;
    }
  }

  // Note: Group accounts/transactions sync to Firestore once membership is also mirrored in Firestore (Cloud Functions mode).
  for (const ga of pending.groupAccounts) {
    await putGroupAccount({ ...ga, syncState: 'synced' });
  }
  for (const gt of pending.groupTransactions) {
    await putGroupTransaction({ ...gt, syncState: 'synced' });
  }

  return { syncedCount, failedCount };
}
