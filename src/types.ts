export type LanguageCode = 'en' | 'bn';
export type ThemeMode = 'light' | 'dark';
export type CurrencyCode = 'BDT' | 'INR' | 'USD';
export type TransactionType = 'income' | 'expense' | 'received' | 'outstanding';
export type SyncState = 'synced' | 'pending';

export type ScreenId =
  | 'dashboard'
  | 'personal-accounts'
  | 'customer-details'
  | 'add-transaction'
  | 'history'
  | 'create-group'
  | 'join-group'
  | 'my-groups'
  | 'group-dashboard'
  | 'group-members'
  | 'reports'
  | 'settings'
  | 'profile';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoUrl: string;
  language: LanguageCode;
  theme: ThemeMode;
  currency: CurrencyCode;
  createdAt: number;
  updatedAt: number;
}

export interface PersonalAccount {
  accountId: string;
  ownerUid: string;
  customerName: string;
  phone: string;
  address: string;
  note: string;
  defaultRate?: number;
  createdAt: number;
  updatedAt: number;
  syncState: SyncState;
}

export interface AccountingTransaction {
  transactionId: string;
  ownerUid: string;
  accountId: string;
  customerName?: string;
  type: TransactionType;
  amount: number;
  quantityLiters?: number;
  ratePerLiter?: number;
  description: string;
  transactionDate: string; // YYYY-MM-DD
  createdAt: number;
  updatedAt: number;
  syncState: SyncState;
  // Optional fields for group transactions
  groupId?: string;
  ownerName?: string;
  sharedWithGroup?: boolean;
}

export interface GroupInfo {
  groupId: string;
  groupName: string;
  description: string;
  adminUid: string;
  adminName: string;
  memberCount: number;
  myRole: 'admin' | 'member';
  createdAt: string;
  updatedAt: string;
  joinedAt?: string;
}

export interface GroupMemberInfo {
  membershipId: string;
  groupId: string;
  uid: string;
  displayName: string;
  email: string;
  photoUrl: string;
  role: 'admin' | 'member';
  status: 'active' | 'removed';
  joinedAt: string;
}

export interface GroupAccount {
  accountId: string;
  groupId: string;
  ownerUid: string;
  customerName: string;
  phone: string;
  createdAt: number;
  updatedAt: number;
  syncState: SyncState;
}

export interface GroupActivityItem {
  activityId: string;
  groupId: string;
  actorUid: string;
  actorName: string;
  action: string;
  summary: string;
  createdAt: string;
}

export interface LedgerTotals {
  income: number;
  expense: number;
  received: number;
  outstanding: number;
  netBalance: number;
}

export const BRAND_ASSETS = {
  logo: '/src/assets/images/milk_khata_logo_1797787960134.jpg',
  splash: '/src/assets/images/milk_khata_splash_art_1797787960167.jpg',
  editorial: '/src/assets/images/milk_khata_signin_editorial_1797787961336.jpg',
};
