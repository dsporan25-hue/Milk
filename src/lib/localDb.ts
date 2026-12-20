import { openDB, type IDBPDatabase } from 'idb';
import type {
  AccountingTransaction,
  CurrencyCode,
  GroupAccount,
  LanguageCode,
  PersonalAccount,
  ThemeMode,
  UserProfile,
} from '../types';

export interface LocalPreferences {
  key: 'prefs';
  language: LanguageCode;
  theme: ThemeMode;
  currency: CurrencyCode;
}

export interface PendingDelete {
  id: string;
  collection: 'personal_accounts' | 'personal_transactions' | 'group_accounts' | 'group_transactions';
  ownerUid: string;
  createdAt: number;
}

interface MilkKhataSchema {
  profile: { key: string; value: UserProfile };
  preferences: { key: string; value: LocalPreferences };
  personalAccounts: { key: string; value: PersonalAccount };
  personalTransactions: { key: string; value: AccountingTransaction };
  groupAccounts: { key: string; value: GroupAccount };
  groupTransactions: { key: string; value: AccountingTransaction };
  pendingDeletes: { key: string; value: PendingDelete };
}

const DB_NAME = 'milk-khata-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<MilkKhataSchema>> | null = null;

function getDb(): Promise<IDBPDatabase<MilkKhataSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<MilkKhataSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('profile')) {
          db.createObjectStore('profile', { keyPath: 'uid' });
        }
        if (!db.objectStoreNames.contains('preferences')) {
          db.createObjectStore('preferences', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('personalAccounts')) {
          db.createObjectStore('personalAccounts', { keyPath: 'accountId' });
        }
        if (!db.objectStoreNames.contains('personalTransactions')) {
          db.createObjectStore('personalTransactions', { keyPath: 'transactionId' });
        }
        if (!db.objectStoreNames.contains('groupAccounts')) {
          db.createObjectStore('groupAccounts', { keyPath: 'accountId' });
        }
        if (!db.objectStoreNames.contains('groupTransactions')) {
          db.createObjectStore('groupTransactions', { keyPath: 'transactionId' });
        }
        if (!db.objectStoreNames.contains('pendingDeletes')) {
          db.createObjectStore('pendingDeletes', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function loadPreferences(): Promise<LocalPreferences> {
  try {
    const db = await getDb();
    const prefs = await db.get('preferences', 'prefs');
    if (prefs) return prefs;
  } catch (err) {
    console.warn('[MilkKhata] loadPreferences fallback:', err);
  }
  return { key: 'prefs', language: 'en', theme: 'light', currency: 'BDT' };
}

export async function savePreferences(prefs: Partial<Omit<LocalPreferences, 'key'>>): Promise<LocalPreferences> {
  const current = await loadPreferences();
  const next: LocalPreferences = { ...current, ...prefs, key: 'prefs' };
  const db = await getDb();
  await db.put('preferences', next);
  return next;
}

export async function saveLocalProfile(profile: UserProfile): Promise<void> {
  const db = await getDb();
  await db.put('profile', profile);
}

export async function getLocalProfile(uid: string): Promise<UserProfile | undefined> {
  const db = await getDb();
  return db.get('profile', uid);
}

export async function getPersonalAccounts(ownerUid: string): Promise<PersonalAccount[]> {
  const db = await getDb();
  const all = await db.getAll('personalAccounts');
  return all
    .filter((a) => a.ownerUid === ownerUid)
    .sort((a, b) => a.customerName.localeCompare(b.customerName));
}

export async function putPersonalAccount(account: PersonalAccount): Promise<void> {
  const db = await getDb();
  await db.put('personalAccounts', account);
}

export async function deletePersonalAccountLocal(accountId: string): Promise<void> {
  const db = await getDb();
  await db.delete('personalAccounts', accountId);
}

export async function getPersonalTransactions(ownerUid: string): Promise<AccountingTransaction[]> {
  const db = await getDb();
  const all = await db.getAll('personalTransactions');
  return all
    .filter((t) => t.ownerUid === ownerUid)
    .sort((a, b) => {
      if (a.transactionDate !== b.transactionDate) {
        return b.transactionDate.localeCompare(a.transactionDate);
      }
      return b.createdAt - a.createdAt;
    });
}

export async function putPersonalTransaction(tx: AccountingTransaction): Promise<void> {
  const db = await getDb();
  await db.put('personalTransactions', tx);
}

export async function deletePersonalTransactionLocal(transactionId: string): Promise<void> {
  const db = await getDb();
  await db.delete('personalTransactions', transactionId);
}

export async function getGroupAccounts(groupId: string, ownerUid: string): Promise<GroupAccount[]> {
  const db = await getDb();
  const all = await db.getAll('groupAccounts');
  return all
    .filter((a) => a.groupId === groupId && a.ownerUid === ownerUid)
    .sort((a, b) => a.customerName.localeCompare(b.customerName));
}

export async function putGroupAccount(account: GroupAccount): Promise<void> {
  const db = await getDb();
  await db.put('groupAccounts', account);
}

export async function deleteGroupAccountLocal(accountId: string): Promise<void> {
  const db = await getDb();
  await db.delete('groupAccounts', accountId);
}

export async function getGroupTransactions(groupId: string): Promise<AccountingTransaction[]> {
  const db = await getDb();
  const all = await db.getAll('groupTransactions');
  return all
    .filter((t) => t.groupId === groupId)
    .sort((a, b) => {
      if (a.transactionDate !== b.transactionDate) {
        return b.transactionDate.localeCompare(a.transactionDate);
      }
      return b.createdAt - a.createdAt;
    });
}

export async function putGroupTransaction(tx: AccountingTransaction): Promise<void> {
  const db = await getDb();
  await db.put('groupTransactions', tx);
}

export async function deleteGroupTransactionLocal(transactionId: string): Promise<void> {
  const db = await getDb();
  await db.delete('groupTransactions', transactionId);
}

export async function queuePendingDelete(item: PendingDelete): Promise<void> {
  const db = await getDb();
  await db.put('pendingDeletes', item);
}

export async function getPendingDeletes(ownerUid: string): Promise<PendingDelete[]> {
  const db = await getDb();
  const all = await db.getAll('pendingDeletes');
  return all.filter((d) => d.ownerUid === ownerUid);
}

export async function removePendingDelete(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('pendingDeletes', id);
}

export async function getAllPendingForSync(ownerUid: string): Promise<{
  personalAccounts: PersonalAccount[];
  personalTransactions: AccountingTransaction[];
  groupAccounts: GroupAccount[];
  groupTransactions: AccountingTransaction[];
  pendingDeletes: PendingDelete[];
}> {
  const db = await getDb();
  const [pa, pt, ga, gt, del] = await Promise.all([
    db.getAll('personalAccounts'),
    db.getAll('personalTransactions'),
    db.getAll('groupAccounts'),
    db.getAll('groupTransactions'),
    db.getAll('pendingDeletes'),
  ]);
  return {
    personalAccounts: pa.filter((x) => x.ownerUid === ownerUid && x.syncState === 'pending'),
    personalTransactions: pt.filter((x) => x.ownerUid === ownerUid && x.syncState === 'pending'),
    groupAccounts: ga.filter((x) => x.ownerUid === ownerUid && x.syncState === 'pending'),
    groupTransactions: gt.filter((x) => x.ownerUid === ownerUid && x.syncState === 'pending'),
    pendingDeletes: del.filter((x) => x.ownerUid === ownerUid),
  };
}
