# Milk Khata Security Specification

## 1. Data Invariants

1. **Personal Isolation**: Every `users/{uid}`, `personal_accounts/{accountId}`, and `personal_transactions/{transactionId}` document is strictly scoped to its verified Google `ownerUid`. No other user—including group administrators—can read, list, modify, or delete it.
2. **Referential Integrity**: Every `personal_transactions` write requires an existing `personal_accounts/{accountId}` owned by the caller. Every `group_transactions` write requires an existing `group_accounts/{accountId}` owned by the caller inside the same `groupId`, plus active membership.
3. **No Plaintext Passwords or Exposed Hashes**: Group passwords are never stored in plaintext. `group_invites/{groupId}` stores only a salted `scrypt-v1` hash and is strictly unreadable by ordinary members and non-members (admin-only / Cloud Function only).
4. **Strict RBAC & Non-Escalation**: Only the creator (`groups/{groupId}.adminUid`) holds the `admin` role. Ordinary users cannot self-promote to `admin`, overwrite `adminUid`, or alter other users' memberships.
5. **Deterministic Deduplication**: Membership IDs use `${groupId}_${uid}` so duplicate memberships cannot exist in Firestore.
6. **Explicit Sharing Only**: `group_transactions` are private to `ownerUid` unless `sharedWithGroup == true`. Group-wide reports never expose private member transactions or personal accounting records.
7. **Strict Validation & Timestamps**: All IDs match `^[a-zA-Z0-9_\-]+$`, all strings enforce explicit min/max lengths, all amounts must be strictly positive bounded numbers (`amount > 0 && amount <= 100000000`), and `createdAt`/`updatedAt` must equal `request.time`.

## 2. The Dirty Dozen Adversarial Payloads

1. **Identity Spoofing on Personal Account**: `{ "accountId": "acc_1", "ownerUid": "victim_uid", "customerName": "Test", "phone": "" }` sent by `attacker_uid` → `PERMISSION_DENIED`.
2. **Cross-User Personal Transaction Read**: `get /personal_transactions/tx_victim` by `attacker_uid` → `PERMISSION_DENIED`.
3. **Admin Snooping Personal Records**: Group admin queries `/personal_transactions` where `ownerUid == member_uid` → `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Creating a `UserProfile` with extra field `"isAdmin": true` → `PERMISSION_DENIED` (`hasOnly`).
5. **Unverified Email Bypass**: Token with `email_verified: false` attempts write on `/users/{uid}` → `PERMISSION_DENIED`.
6. **Negative / Zero Amount Poisoning**: `personal_transactions` with `"amount": -500` or `"amount": 0` → `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: Document ID containing 500 chars or `/../admin` → `PERMISSION_DENIED` (`isValidId`).
8. **Invite Hash Scraping**: Ordinary member runs `get /group_invites/{groupId}` → `PERMISSION_DENIED`.
9. **Self-Promotion to Admin**: Member updates `/group_members/{groupId}_{memberUid}` setting `"role": "admin"` → `PERMISSION_DENIED`.
10. **Unauthorized Group Join Bypass**: Non-member creates `/group_members/{groupId}_{attackerUid}` directly without admin/server verification → `PERMISSION_DENIED`.
11. **Private Group Transaction Leak**: Admin or another member reads `/group_transactions/{txId}` where `sharedWithGroup == false` → `PERMISSION_DENIED`.
12. **Client Timestamp Forgery / Immutable Field Rewrite**: Updating `personal_transactions` changing `createdAt` or `ownerUid` or passing a past `updatedAt` → `PERMISSION_DENIED`.

## 3. Red Team Verification Checklist

- Global default-deny rule placed first inside `match /databases/{database}/documents`.
- Every single `allow list` rule enforces `resource.data` ownership/membership boundaries directly (no blanket `isSignedIn()` reads).
- Every `allow create` and `allow update` calls its standalone `isValid[Entity]()` blueprint function.
- Every `allow update` enforces `affectedKeys().hasOnly(...)` and immortal-field equality (`createdAt`, `ownerUid`, `groupId`, `uid`).
- All `request.resource` checks are absent from `allow read` and `allow delete` blocks.
