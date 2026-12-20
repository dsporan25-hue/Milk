import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BarChart3,
  History,
  Home,
  Menu,
  Moon,
  Plus,
  Settings,
  Sun,
  User as UserIcon,
  Users,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import {
  type AccountingTransaction,
  type CurrencyCode,
  type GroupAccount,
  type GroupActivityItem,
  type GroupInfo,
  type GroupMemberInfo,
  type LanguageCode,
  type PersonalAccount,
  type ScreenId,
  type ThemeMode,
  type TransactionType,
  type UserProfile,
} from './types';
import {
  FIREBASE_CONFIGURED,
  deletePersonalAccountCloud,
  deletePersonalTransactionCloud,
  fetchPersonalAccountsCloud,
  fetchPersonalTransactionsCloud,
  formatAuthError,
  getRuntimeOriginInfo,
  isUnauthorizedDomainError,
  logoutUser,
  signInWithGoogle,
  subscribeToAuth,
  syncPendingToCloud,
  syncUserProfileToCloud,
  testConnection,
  updateCloudProfilePrefs,
  upsertPersonalAccountCloud,
  upsertPersonalTransactionCloud,
} from './lib/firebase';
import {
  deleteGroupAccountLocal,
  deleteGroupTransactionLocal,
  deletePersonalAccountLocal,
  deletePersonalTransactionLocal,
  getAllPendingForSync,
  getGroupAccounts,
  getGroupTransactions,
  getLocalProfile,
  getPersonalAccounts,
  getPersonalTransactions,
  loadPreferences,
  putGroupAccount,
  putGroupTransaction,
  putPersonalAccount,
  putPersonalTransaction,
  queuePendingDelete,
  saveLocalProfile,
  savePreferences,
} from './lib/localDb';
import {
  fetchGroupActivityApi,
  fetchGroupMembersApi,
  fetchMyGroupsApi,
  logGroupActivityApi,
} from './lib/groupApi';
import { computeTotals, generateId } from './lib/accounting';
import { getStrings } from './lib/i18n';
import { MilkKhataLogo, UserAvatar } from './components/BrandAvatar';
import { SplashScreen } from './components/SplashScreen';
import { SignInScreen } from './components/SignInScreen';
import { DashboardView } from './components/DashboardView';
import { PersonalAccountsView } from './components/PersonalAccountsView';
import { CustomerDetailsView } from './components/CustomerDetailsView';
import { TransactionFormView } from './components/TransactionFormView';
import { TransactionHistoryView } from './components/TransactionHistoryView';
import { CreateGroupView } from './components/CreateGroupView';
import { JoinGroupView } from './components/JoinGroupView';
import { MyGroupsView } from './components/MyGroupsView';
import { GroupDashboardView } from './components/GroupDashboardView';
import { GroupMembersView } from './components/GroupMembersView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { ProfileView } from './components/ProfileView';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [lang, setLang] = useState<LanguageCode>('en');
  const langRef = React.useRef<LanguageCode>('en');
  langRef.current = lang;
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [currency, setCurrency] = useState<CurrencyCode>('BDT');
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [firebaseConnected, setFirebaseConnected] = useState(FIREBASE_CONFIGURED);
  const [signInBusy, setSignInBusy] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [screen, setScreen] = useState<ScreenId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Personal Accounting State
  const [accounts, setAccounts] = useState<PersonalAccount[]>([]);
  const [transactions, setTransactions] = useState<AccountingTransaction[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [txContext, setTxContext] = useState<{
    mode: 'personal' | 'group';
    initialAccountId?: string;
    editingTx?: AccountingTransaction | null;
    returnTo: ScreenId;
  }>({ mode: 'personal', returnTo: 'dashboard' });

  // Group State
  const [groups, setGroups] = useState<GroupInfo[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [activeGroup, setActiveGroup] = useState<GroupInfo | null>(null);
  const [groupMembers, setGroupMembers] = useState<GroupMemberInfo[]>([]);
  const [groupAccounts, setGroupAccounts] = useState<GroupAccount[]>([]);
  const [groupTransactions, setGroupTransactions] = useState<AccountingTransaction[]>([]);
  const [groupActivity, setGroupActivity] = useState<GroupActivityItem[]>([]);

  // Sync & Toast
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone: 'success' | 'error' | 'info' } | null>(
    null
  );

  const notify = useCallback((msg: string, tone: 'success' | 'error' | 'info' = 'info') => {
    setToast({ msg, tone });
    setTimeout(() => setToast((prev) => (prev?.msg === msg ? null : prev)), 3600);
  }, []);

  const refreshPendingCount = useCallback(async (uid: string) => {
    const p = await getAllPendingForSync(uid);
    const total =
      p.personalAccounts.length +
      p.personalTransactions.length +
      p.groupAccounts.length +
      p.groupTransactions.length +
      p.pendingDeletes.length;
    setPendingCount(total);
  }, []);

  // Load saved UI prefs & startup connection check
  useEffect(() => {
    loadPreferences().then((p) => {
      setLang(p.language);
      setTheme(p.theme);
      setCurrency(p.currency);
    });
    testConnection()
      .then((ok) => setFirebaseConnected(FIREBASE_CONFIGURED && ok))
      .catch(() => setFirebaseConnected(FIREBASE_CONFIGURED));

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Sync Tailwind dark class & document language
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    root.lang = lang;
  }, [theme, lang]);

  // Load workspace data for signed-in user
  const loadWorkspace = useCallback(
    async (user: User, prefs: { language: LanguageCode; theme: ThemeMode; currency: CurrencyCode }) => {
      const uid = user.uid;
      // 1. Load local offline cache immediately (zero-latency startup)
      const [localAccs, localTxs, cachedProfile] = await Promise.all([
        getPersonalAccounts(uid),
        getPersonalTransactions(uid),
        getLocalProfile(uid),
      ]);
      setAccounts(localAccs);
      setTransactions(localTxs);
      const fallbackProfile: UserProfile = cachedProfile || {
        uid,
        name: user.displayName || user.email?.split('@')[0] || 'User',
        email: user.email || '',
        photoUrl: user.photoURL || '',
        language: prefs.language,
        theme: prefs.theme,
        currency: prefs.currency,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setProfile(fallbackProfile);
      await saveLocalProfile(fallbackProfile);
      await refreshPendingCount(uid);

      // 2. Online cloud sync + merge
      if (navigator.onLine) {
        try {
          const syncedProfile = await syncUserProfileToCloud(user, prefs);
          setProfile(syncedProfile);
          await saveLocalProfile(syncedProfile);

          // Push any pending offline entries first
          await syncPendingToCloud(uid);

          // Pull latest cloud personal records
          const [cloudAccs, cloudTxs] = await Promise.all([
            fetchPersonalAccountsCloud(uid),
            fetchPersonalTransactionsCloud(uid),
          ]);
          for (const a of cloudAccs) await putPersonalAccount(a);
          for (const tx of cloudTxs) await putPersonalTransaction(tx);

          const [mergedAccs, mergedTxs] = await Promise.all([
            getPersonalAccounts(uid),
            getPersonalTransactions(uid),
          ]);
          setAccounts(mergedAccs);
          setTransactions(mergedTxs);
          await refreshPendingCount(uid);
        } catch (err) {
          console.warn('[MilkKhata] Cloud sync deferred (offline/rules):', err);
        }

        // Load groups from server vault
        try {
          setGroupsLoading(true);
          const myGroups = await fetchMyGroupsApi();
          setGroups(myGroups);
        } catch {
          // Non-fatal: personal accounting always works independently
        } finally {
          setGroupsLoading(false);
        }
      }
    },
    [refreshPendingCount]
  );

  // Subscribe to Firebase auth state (persists login across restarts)
  useEffect(() => {
    const unsub = subscribeToAuth(async (user) => {
      if (user && !user.emailVerified) {
        await logoutUser().catch(() => {});
        setFbUser(null);
        setProfile(null);
        setSignInError(
          langRef.current === 'bn'
            ? 'অনুগ্রহ করে ভেরিফাইড Google/Gmail অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।'
            : 'Please sign in with a verified Google (Gmail) account.'
        );
        setAuthReady(true);
        return;
      }
      setFbUser(user);
      if (user) {
        const prefs = await loadPreferences();
        await loadWorkspace(user, prefs);
      } else {
        setProfile(null);
        setAccounts([]);
        setTransactions([]);
        setGroups([]);
        setActiveGroup(null);
        setPendingCount(0);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [loadWorkspace]);

  const handleSyncNow = useCallback(async () => {
    if (!fbUser || !isOnline || syncing) return;
    setSyncing(true);
    try {
      const { syncedCount } = await syncPendingToCloud(fbUser.uid);
      const [cloudAccs, cloudTxs] = await Promise.all([
        fetchPersonalAccountsCloud(fbUser.uid),
        fetchPersonalTransactionsCloud(fbUser.uid),
      ]);
      for (const a of cloudAccs) await putPersonalAccount(a);
      for (const tx of cloudTxs) await putPersonalTransaction(tx);
      setAccounts(await getPersonalAccounts(fbUser.uid));
      setTransactions(await getPersonalTransactions(fbUser.uid));
      await refreshPendingCount(fbUser.uid);
      notify(
        lang === 'bn'
          ? `সিঙ্ক সম্পন্ন (${syncedCount}টি পরিবর্তন)`
          : `Synced successfully (${syncedCount} updates)`,
        'success'
      );
    } catch {
      notify(
        lang === 'bn' ? 'সিঙ্ক করতে সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।' : 'Sync failed. Entries stay saved locally.',
        'error'
      );
    } finally {
      setSyncing(false);
    }
  }, [fbUser, isOnline, syncing, lang, notify, refreshPendingCount]);

  // Automatic background sync when connectivity returns
  useEffect(() => {
    if (isOnline && fbUser && pendingCount > 0 && !syncing) {
      handleSyncNow();
    }
  }, [isOnline, fbUser, pendingCount, syncing, handleSyncNow]);

  const handleGoogleSignIn = async () => {
    if (!FIREBASE_CONFIGURED) {
      setSignInError(
        lang === 'bn'
          ? 'Firebase কানেকশন পাওয়া যায়নি।'
          : 'Firebase connection is not configured.'
      );
      return;
    }
    if (!isOnline) {
      setSignInError(
        lang === 'bn'
          ? 'প্রথমবার Gmail সাইন-ইন করতে ইন্টারনেট সংযোগ চালু করুন।'
          : 'Please connect to the internet to sign in with Google (Gmail).'
      );
      return;
    }
    setSignInBusy(true);
    setSignInError(null);
    setUnauthorizedHost(null);
    try {
      const user = await signInWithGoogle();
      if (!user.emailVerified) {
        await logoutUser().catch(() => {});
        setSignInError(
          lang === 'bn'
            ? 'অনুগ্রহ করে ভেরিফাইড Google/Gmail অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।'
            : 'Please sign in with a verified Google (Gmail) account.'
        );
        return;
      }
      setScreen('dashboard');
    } catch (err) {
      if (isUnauthorizedDomainError(err)) {
        setUnauthorizedHost(getRuntimeOriginInfo().hostname || null);
      }
      setSignInError(formatAuthError(err, lang));
    } finally {
      setSignInBusy(false);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    setScreen('dashboard');
    notify(lang === 'bn' ? 'সফলভাবে লগ আউট হয়েছে।' : 'Signed out safely.', 'info');
  };

  const updatePref = async (patch: {
    language?: LanguageCode;
    theme?: ThemeMode;
    currency?: CurrencyCode;
  }) => {
    const next = await savePreferences(patch);
    setLang(next.language);
    setTheme(next.theme);
    setCurrency(next.currency);
    if (fbUser && profile) {
      const updated = { ...profile, ...patch, updatedAt: Date.now() };
      setProfile(updated);
      await saveLocalProfile(updated);
      if (isOnline) {
        updateCloudProfilePrefs(
          fbUser.uid,
          updated.name,
          updated.photoUrl,
          next.language,
          next.theme,
          next.currency
        ).catch(() => {});
      }
    }
  };

  // Personal Account CRUD (Offline-First!)
  const handleSavePersonalAccount = async (input: {
    accountId?: string;
    customerName: string;
    phone: string;
    address: string;
    note: string;
    defaultRate?: number;
  }) => {
    if (!fbUser) return;
    const now = Date.now();
    const existing = input.accountId ? accounts.find((a) => a.accountId === input.accountId) : null;
    const record: PersonalAccount = {
      accountId: existing?.accountId || generateId('acc'),
      ownerUid: fbUser.uid,
      customerName: input.customerName,
      phone: input.phone,
      address: input.address,
      note: input.note,
      defaultRate: input.defaultRate,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      syncState: 'pending',
    };
    await putPersonalAccount(record);
    setAccounts(await getPersonalAccounts(fbUser.uid));
    await refreshPendingCount(fbUser.uid);

    if (isOnline) {
      try {
        await upsertPersonalAccountCloud(record, !existing);
        await putPersonalAccount({ ...record, syncState: 'synced' });
        setAccounts(await getPersonalAccounts(fbUser.uid));
        await refreshPendingCount(fbUser.uid);
      } catch {
        // Stays safely marked pending for next sync
      }
    }
    notify(lang === 'bn' ? 'ক্রেতা সংরক্ষিত হয়েছে।' : 'Customer saved.', 'success');
  };

  const handleDeletePersonalAccount = async (accountId: string) => {
    if (!fbUser) return;
    await deletePersonalAccountLocal(accountId);
    const linked = transactions.filter((tx) => tx.accountId === accountId);
    for (const tx of linked) {
      await deletePersonalTransactionLocal(tx.transactionId);
      if (isOnline) {
        deletePersonalTransactionCloud(tx.transactionId).catch(() =>
          queuePendingDelete({
            id: tx.transactionId,
            collection: 'personal_transactions',
            ownerUid: fbUser.uid,
            createdAt: Date.now(),
          })
        );
      } else {
        await queuePendingDelete({
          id: tx.transactionId,
          collection: 'personal_transactions',
          ownerUid: fbUser.uid,
          createdAt: Date.now(),
        });
      }
    }

    if (isOnline) {
      try {
        await deletePersonalAccountCloud(accountId);
      } catch {
        await queuePendingDelete({
          id: accountId,
          collection: 'personal_accounts',
          ownerUid: fbUser.uid,
          createdAt: Date.now(),
        });
      }
    } else {
      await queuePendingDelete({
        id: accountId,
        collection: 'personal_accounts',
        ownerUid: fbUser.uid,
        createdAt: Date.now(),
      });
    }

    setAccounts(await getPersonalAccounts(fbUser.uid));
    setTransactions(await getPersonalTransactions(fbUser.uid));
    await refreshPendingCount(fbUser.uid);
    if (selectedAccountId === accountId) {
      setSelectedAccountId(null);
      setScreen('personal-accounts');
    }
    notify(lang === 'bn' ? 'ক্রেতা মুছে ফেলা হয়েছে।' : 'Customer deleted.', 'info');
  };

  // Transaction CRUD (Personal & Group)
  const handleSaveTransaction = async (input: {
    transactionId?: string;
    accountId: string;
    type: TransactionType;
    amount: number;
    quantityLiters?: number;
    ratePerLiter?: number;
    description: string;
    transactionDate: string;
    sharedWithGroup?: boolean;
  }) => {
    if (!fbUser) return;
    const now = Date.now();

    if (txContext.mode === 'group' && activeGroup) {
      const existing = input.transactionId
        ? groupTransactions.find((x) => x.transactionId === input.transactionId)
        : null;
      const gAcc = groupAccounts.find((a) => a.accountId === input.accountId);
      const record: AccountingTransaction = {
        transactionId: existing?.transactionId || generateId('gtx'),
        ownerUid: fbUser.uid,
        ownerName: profile?.name || fbUser.displayName || 'Member',
        groupId: activeGroup.groupId,
        accountId: input.accountId,
        customerName: gAcc?.customerName,
        type: input.type,
        amount: input.amount,
        quantityLiters: input.quantityLiters,
        ratePerLiter: input.ratePerLiter,
        description: input.description,
        transactionDate: input.transactionDate,
        sharedWithGroup: Boolean(input.sharedWithGroup),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
        syncState: 'synced',
      };
      await putGroupTransaction(record);
      setGroupTransactions(await getGroupTransactions(activeGroup.groupId));
      if (record.sharedWithGroup && isOnline) {
        logGroupActivityApi(
          activeGroup.groupId,
          'shared_entry',
          `${record.ownerName} shared a ${record.type} entry (${record.amount})`
        )
          .then(() => fetchGroupActivityApi(activeGroup.groupId).then(setGroupActivity))
          .catch(() => {});
      }
      notify(lang === 'bn' ? 'গ্রুপ এন্ট্রি সংরক্ষিত হয়েছে।' : 'Group entry saved.', 'success');
      setScreen('group-dashboard');
      return;
    }

    const existing = input.transactionId
      ? transactions.find((x) => x.transactionId === input.transactionId)
      : null;
    const acc = accounts.find((a) => a.accountId === input.accountId);
    const record: AccountingTransaction = {
      transactionId: existing?.transactionId || generateId('tx'),
      ownerUid: fbUser.uid,
      accountId: input.accountId,
      customerName: acc?.customerName,
      type: input.type,
      amount: input.amount,
      quantityLiters: input.quantityLiters,
      ratePerLiter: input.ratePerLiter,
      description: input.description,
      transactionDate: input.transactionDate,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      syncState: 'pending',
    };
    await putPersonalTransaction(record);
    setTransactions(await getPersonalTransactions(fbUser.uid));
    await refreshPendingCount(fbUser.uid);

    if (isOnline) {
      try {
        await upsertPersonalTransactionCloud(record, !existing);
        await putPersonalTransaction({ ...record, syncState: 'synced' });
        setTransactions(await getPersonalTransactions(fbUser.uid));
        await refreshPendingCount(fbUser.uid);
      } catch {
        // Stays pending locally
      }
    }
    notify(lang === 'bn' ? 'লেনদেন সংরক্ষিত হয়েছে।' : 'Transaction saved.', 'success');
    setScreen(txContext.returnTo);
  };

  const handleDeletePersonalTx = async (tx: AccountingTransaction) => {
    if (!fbUser) return;
    await deletePersonalTransactionLocal(tx.transactionId);
    if (isOnline) {
      try {
        await deletePersonalTransactionCloud(tx.transactionId);
      } catch {
        await queuePendingDelete({
          id: tx.transactionId,
          collection: 'personal_transactions',
          ownerUid: fbUser.uid,
          createdAt: Date.now(),
        });
      }
    } else {
      await queuePendingDelete({
        id: tx.transactionId,
        collection: 'personal_transactions',
        ownerUid: fbUser.uid,
        createdAt: Date.now(),
      });
    }
    setTransactions(await getPersonalTransactions(fbUser.uid));
    await refreshPendingCount(fbUser.uid);
    notify(lang === 'bn' ? 'লেনদেন মুছে ফেলা হয়েছে।' : 'Transaction deleted.', 'info');
  };

  // Group Operations
  const refreshMyGroups = useCallback(async () => {
    if (!fbUser || !isOnline) return;
    setGroupsLoading(true);
    try {
      setGroups(await fetchMyGroupsApi());
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load groups.', 'error');
    } finally {
      setGroupsLoading(false);
    }
  }, [fbUser, isOnline, notify]);

  const openGroup = useCallback(
    async (group: GroupInfo) => {
      if (!fbUser) return;
      setActiveGroup(group);
      setScreen('group-dashboard');
      setGroupAccounts(await getGroupAccounts(group.groupId, fbUser.uid));
      setGroupTransactions(await getGroupTransactions(group.groupId));
      if (isOnline) {
        try {
          const [memRes, actRes] = await Promise.all([
            fetchGroupMembersApi(group.groupId),
            fetchGroupActivityApi(group.groupId),
          ]);
          setGroupMembers(memRes.members);
          setGroupActivity(actRes);
        } catch {
          // Keep cached local view
        }
      }
    },
    [fbUser, isOnline]
  );

  const totals = useMemo(() => computeTotals(transactions), [transactions]);
  const selectedAccount = useMemo(
    () => accounts.find((a) => a.accountId === selectedAccountId) || null,
    [accounts, selectedAccountId]
  );
  const t = getStrings(lang);

  const navItems: Array<{
    id: ScreenId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: t.navDashboard, icon: Home },
    { id: 'personal-accounts', label: t.navPersonal, icon: Wallet },
    { id: 'history', label: t.navHistory, icon: History },
    { id: 'my-groups', label: t.navGroups, icon: Users },
    { id: 'reports', label: t.navReports, icon: BarChart3 },
    { id: 'settings', label: t.navSettings, icon: Settings },
    { id: 'profile', label: t.navProfile, icon: UserIcon },
  ];

  const isNavActive = (id: ScreenId) => {
    if (screen === id) return true;
    if (id === 'personal-accounts' && screen === 'customer-details') return true;
    if (
      id === 'my-groups' &&
      ['create-group', 'join-group', 'group-dashboard', 'group-members'].includes(screen)
    ) {
      return true;
    }
    return false;
  };

  if (showSplash) {
    return <SplashScreen onDone={() => setShowSplash(false)} />;
  }

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F6FA] dark:bg-[#0B0F1E]">
        <MilkKhataLogo size={56} className="animate-pulse" />
      </div>
    );
  }

  if (!fbUser || !fbUser.emailVerified || !profile) {
    return (
      <SignInScreen
        lang={lang}
        onChangeLang={(next) => updatePref({ language: next })}
        onGoogleSignIn={handleGoogleSignIn}
        busy={signInBusy}
        error={signInError}
        unauthorizedHost={unauthorizedHost}
        firebaseReady={firebaseConnected}
        isOnline={isOnline}
      />
    );
  }

  const renderScreen = () => {
    switch (screen) {
      case 'dashboard':
        return (
          <DashboardView
            profile={profile}
            lang={lang}
            currency={currency}
            totals={totals}
            transactions={transactions}
            accounts={accounts}
            groupCount={groups.length}
            pendingCount={pendingCount}
            syncing={syncing}
            onSyncNow={handleSyncNow}
            onNavigate={setScreen}
            onQuickAddTransaction={() => {
              setTxContext({ mode: 'personal', editingTx: null, returnTo: 'dashboard' });
              setScreen('add-transaction');
            }}
          />
        );
      case 'personal-accounts':
        return (
          <PersonalAccountsView
            lang={lang}
            currency={currency}
            accounts={accounts}
            transactions={transactions}
            onSaveAccount={handleSavePersonalAccount}
            onDeleteAccount={handleDeletePersonalAccount}
            onOpenCustomer={(id) => {
              setSelectedAccountId(id);
              setScreen('customer-details');
            }}
          />
        );
      case 'customer-details':
        if (!selectedAccount) {
          setScreen('personal-accounts');
          return null;
        }
        return (
          <CustomerDetailsView
            lang={lang}
            currency={currency}
            account={selectedAccount}
            transactions={transactions.filter((x) => x.accountId === selectedAccount.accountId)}
            onBack={() => setScreen('personal-accounts')}
            onAddEntry={(accountId) => {
              setTxContext({
                mode: 'personal',
                initialAccountId: accountId,
                editingTx: null,
                returnTo: 'customer-details',
              });
              setScreen('add-transaction');
            }}
            onEditTx={(tx) => {
              setTxContext({
                mode: 'personal',
                initialAccountId: tx.accountId,
                editingTx: tx,
                returnTo: 'customer-details',
              });
              setScreen('add-transaction');
            }}
            onDeleteTx={handleDeletePersonalTx}
          />
        );
      case 'add-transaction':
        return (
          <TransactionFormView
            lang={lang}
            currency={currency}
            mode={txContext.mode}
            groupName={activeGroup?.groupName}
            accounts={
              txContext.mode === 'group'
                ? groupAccounts.filter((a) => a.ownerUid === fbUser.uid)
                : accounts
            }
            initialAccountId={txContext.initialAccountId}
            editingTx={txContext.editingTx}
            onCancel={() => setScreen(txContext.returnTo)}
            onGoAddCustomer={() =>
              setScreen(txContext.mode === 'group' ? 'group-dashboard' : 'personal-accounts')
            }
            onSave={handleSaveTransaction}
          />
        );
      case 'history':
        return (
          <TransactionHistoryView
            lang={lang}
            currency={currency}
            accounts={accounts}
            transactions={transactions}
            onAddNew={() => {
              setTxContext({ mode: 'personal', editingTx: null, returnTo: 'history' });
              setScreen('add-transaction');
            }}
            onEdit={(tx) => {
              setTxContext({
                mode: 'personal',
                initialAccountId: tx.accountId,
                editingTx: tx,
                returnTo: 'history',
              });
              setScreen('add-transaction');
            }}
            onDelete={handleDeletePersonalTx}
          />
        );
      case 'create-group':
        return (
          <CreateGroupView
            lang={lang}
            defaultAdminName={profile.name}
            onBack={() => setScreen('my-groups')}
            onCreated={(g) => {
              setGroups((prev) => [g, ...prev]);
              notify(lang === 'bn' ? 'গ্রুপ তৈরি হয়েছে!' : 'Group created!', 'success');
            }}
            onOpenGroup={openGroup}
          />
        );
      case 'join-group':
        return (
          <JoinGroupView
            lang={lang}
            onBack={() => setScreen('my-groups')}
            onJoined={(g) => {
              setGroups((prev) => [g, ...prev.filter((x) => x.groupId !== g.groupId)]);
              notify(lang === 'bn' ? 'গ্রুপে যোগদান সফল!' : 'Joined group!', 'success');
            }}
            onOpenGroup={openGroup}
          />
        );
      case 'my-groups':
        return (
          <MyGroupsView
            lang={lang}
            groups={groups}
            loading={groupsLoading}
            onRefresh={refreshMyGroups}
            onCreateGroup={() => setScreen('create-group')}
            onJoinGroup={() => setScreen('join-group')}
            onOpenGroup={openGroup}
          />
        );
      case 'group-dashboard':
        if (!activeGroup) {
          setScreen('my-groups');
          return null;
        }
        return (
          <GroupDashboardView
            lang={lang}
            currency={currency}
            currentUid={fbUser.uid}
            group={activeGroup}
            groupAccounts={groupAccounts}
            groupTransactions={groupTransactions}
            activity={groupActivity}
            onBack={() => setScreen('my-groups')}
            onOpenMembers={() => setScreen('group-members')}
            onAddGroupCustomer={async (customerName, phone) => {
              const now = Date.now();
              await putGroupAccount({
                accountId: generateId('gacc'),
                groupId: activeGroup.groupId,
                ownerUid: fbUser.uid,
                customerName,
                phone,
                createdAt: now,
                updatedAt: now,
                syncState: 'synced',
              });
              setGroupAccounts(await getGroupAccounts(activeGroup.groupId, fbUser.uid));
              notify(lang === 'bn' ? 'ক্রেতা যোগ হয়েছে।' : 'Group customer added.', 'success');
            }}
            onDeleteGroupCustomer={async (accountId) => {
              await deleteGroupAccountLocal(accountId);
              setGroupAccounts(await getGroupAccounts(activeGroup.groupId, fbUser.uid));
              notify(lang === 'bn' ? 'ক্রেতা মুছে ফেলা হয়েছে।' : 'Customer deleted.', 'info');
            }}
            onAddGroupTransaction={() => {
              setTxContext({ mode: 'group', editingTx: null, returnTo: 'group-dashboard' });
              setScreen('add-transaction');
            }}
            onEditGroupTransaction={(tx) => {
              setTxContext({
                mode: 'group',
                initialAccountId: tx.accountId,
                editingTx: tx,
                returnTo: 'group-dashboard',
              });
              setScreen('add-transaction');
            }}
            onDeleteGroupTransaction={async (tx) => {
              await deleteGroupTransactionLocal(tx.transactionId);
              setGroupTransactions(await getGroupTransactions(activeGroup.groupId));
              notify(lang === 'bn' ? 'এন্ট্রি মুছে ফেলা হয়েছে।' : 'Entry deleted.', 'info');
            }}
          />
        );
      case 'group-members':
        if (!activeGroup) {
          setScreen('my-groups');
          return null;
        }
        return (
          <GroupMembersView
            lang={lang}
            currentUid={fbUser.uid}
            group={activeGroup}
            members={groupMembers}
            onBack={() => setScreen('group-dashboard')}
            onRefresh={() => openGroup(activeGroup)}
            onLeftGroup={() => {
              setGroups((prev) => prev.filter((g) => g.groupId !== activeGroup.groupId));
              setActiveGroup(null);
              setScreen('my-groups');
            }}
            notify={notify}
          />
        );
      case 'reports':
        return (
          <ReportsView
            lang={lang}
            currency={currency}
            accounts={accounts}
            transactions={transactions}
          />
        );
      case 'settings':
        return (
          <SettingsView
            lang={lang}
            theme={theme}
            currency={currency}
            pendingCount={pendingCount}
            isOnline={isOnline}
            syncing={syncing}
            onChangeLang={(next) => updatePref({ language: next })}
            onChangeTheme={(next) => updatePref({ theme: next })}
            onChangeCurrency={(next) => updatePref({ currency: next })}
            onSyncNow={handleSyncNow}
            onLogout={handleLogout}
          />
        );
      case 'profile':
        return (
          <ProfileView
            profile={profile}
            lang={lang}
            accountCount={accounts.length}
            transactionCount={transactions.length}
            groupCount={groups.length}
            onUpdateName={async (newName) => {
              const updated = { ...profile, name: newName, updatedAt: Date.now() };
              setProfile(updated);
              await saveLocalProfile(updated);
              if (isOnline) {
                updateCloudProfilePrefs(
                  fbUser.uid,
                  newName,
                  updated.photoUrl,
                  lang,
                  theme,
                  currency
                ).catch(() => {});
              }
              notify(lang === 'bn' ? 'প্রোফাইল আপডেট হয়েছে।' : 'Profile updated.', 'success');
            }}
            onLogout={handleLogout}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6FA] dark:bg-[#0B0F1E] text-[#11182E] dark:text-[#EFF2FA] flex">
      {/* Signature Midnight Indigo Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#122142] text-white">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10">
          <MilkKhataLogo size={36} className="rounded-xl ring-1 ring-[#F09A2E]/35" />
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            {t.appName}
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white/14 text-white'
                    : 'text-indigo-100/75 hover:bg-white/8 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#F09A2E]' : ''}`} />
                <span className="flex-1 text-left">{item.label}</span>
                {active && <span className="w-1.5 h-1.5 rounded-full bg-[#F09A2E] shrink-0" />}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <button
            type="button"
            onClick={() => setScreen('profile')}
            className="w-full flex items-center gap-3 text-left cursor-pointer group"
          >
            <div className="rounded-full ring-1 ring-[#F09A2E]/45 shrink-0">
              <UserAvatar photoUrl={profile.photoUrl} name={profile.name} size={36} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate group-hover:text-[#F5B45B] transition-colors">
                {profile.name}
              </p>
              <p className="text-xs text-indigo-100/65 truncate">{t.studio}</p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-white/95 dark:bg-[#10162B]/95 backdrop-blur-md border-b border-[#DFE3EE] dark:border-[#222B4A] flex items-center justify-between gap-4 pt-safe">
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="min-w-[40px] min-h-[40px] -ml-2 rounded-lg flex items-center justify-center text-[#11182E] dark:text-[#EFF2FA] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <MilkKhataLogo size={28} className="rounded-lg" />
            <span className="font-display text-base font-bold whitespace-nowrap">{t.appName}</span>
          </div>

          <div className="hidden lg:block font-display text-base font-semibold text-[#11182E] dark:text-[#EFF2FA] whitespace-nowrap">
            {navItems.find((n) => isNavActive(n.id))?.label || t.appName}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => updatePref({ theme: theme === 'light' ? 'dark' : 'light' })}
              aria-label="Toggle theme"
              className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#475372] dark:text-[#93A0C2] hover:bg-[#EEF0F7] dark:hover:bg-[#18203B] cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTxContext({ mode: 'personal', editingTx: null, returnTo: screen });
                setScreen('add-transaction');
              }}
              className="hidden sm:inline-flex min-h-[38px] px-4 rounded-lg bg-[#1B2A59] hover:bg-[#142147] text-white text-xs font-semibold items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.navAddEntry}
            </button>
          </div>
        </header>

        {/* Offline Banner */}
        {!isOnline && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900 px-4 sm:px-6 py-2.5 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>{t.offlineBanner}</span>
          </div>
        )}

        {/* Screen Canvas */}
        <main className="flex-1 w-full max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10">
          {renderScreen()}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (56px compact thumb zone with saffron quick-add trigger) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/95 dark:bg-[#10162B]/95 backdrop-blur-md border-t border-[#DFE3EE] dark:border-[#222B4A] grid grid-cols-5 items-center pb-safe">
        {(
          [
            ['dashboard', t.navDashboard, Home],
            ['personal-accounts', t.navPersonal, Wallet],
          ] as const
        ).map(([id, label, Icon]) => {
          const active = isNavActive(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => setScreen(id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active
                  ? 'text-[#1B2A59] dark:text-[#F09A2E]'
                  : 'text-[#5C6782] dark:text-[#93A0C2]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium whitespace-nowrap">{label}</span>
            </button>
          );
        })}

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => {
              setTxContext({ mode: 'personal', editingTx: null, returnTo: screen });
              setScreen('add-transaction');
            }}
            aria-label={t.navAddEntry}
            className="w-10 h-10 rounded-xl bg-[#F09A2E] hover:bg-[#DC8720] text-[#0B1B3C] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {(
          [
            ['my-groups', t.navGroups, Users],
            ['reports', t.navReports, BarChart3],
          ] as const
        ).map(([id, label, Icon]) => {
          const active = isNavActive(id);
          return (
            <button
              key={id}
              type="button"
              onClick={() => setScreen(id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active
                  ? 'text-[#1B2A59] dark:text-[#F09A2E]'
                  : 'text-[#5C6782] dark:text-[#93A0C2]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[82vw] bg-[#122142] text-white h-full flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <MilkKhataLogo size={30} className="rounded-lg ring-1 ring-[#F09A2E]/35" />
                <span className="font-display text-base font-bold">{t.appName}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-indigo-100 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setScreen(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium cursor-pointer ${
                      active
                        ? 'bg-white/14 text-white'
                        : 'text-indigo-100/75 hover:bg-white/8 hover:text-white'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-[#F09A2E]' : ''}`} />
                    <span className="flex-1 text-left">{item.label}</span>
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-[#F09A2E] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 px-4 py-3 rounded-xl text-sm font-medium text-white max-w-sm ${
            toast.tone === 'error'
              ? 'bg-[#C0264B]'
              : toast.tone === 'success'
                ? 'bg-[#1B2A59]'
                : 'bg-[#1E2746]'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
