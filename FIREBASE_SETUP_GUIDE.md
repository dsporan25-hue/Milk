# Milk Khata — Firebase Setup Guide

Developer: **Md Saiful Islam Poran**  
Studio: **Poran Studio**

## 1. Existing Configured Project

The web app loads Firebase config from `firebase-applet-config.json`. Security rules (`firestore.rules`) are deployed and verified with `@firebase/eslint-plugin-security-rules`.

## 2. Authentication (Google Sign-In)

1. Open **Firebase Console → Authentication → Sign-in method** (`modified-slice-t83b3`).
2. Confirm **Google** provider is enabled with a support email.
3. Under **Authentication → Settings → Authorized domains**:
   - Already authorized for this project:
     - `modified-slice-t83b3.firebaseapp.com` (also used by the updated Android APK)
     - `modified-slice-t83b3.web.app`
     - `ais-dev-jfmyn7e7ivmwnxt3jko7vr-49134668239.asia-east1.run.app`
     - `ais-pre-jfmyn7e7ivmwnxt3jko7vr-49134668239.asia-east1.run.app`
     - `ais-mob-jfmyn7e7ivmwnxt3jko7vr-49134668239.asia-east1.run.app`
   - **Not currently authorized**: `appassets.androidplatform.net` (only needed if you keep running an older APK build). Rebuild the APK from GitHub Actions so it serves from `modified-slice-t83b3.firebaseapp.com`, OR manually add `appassets.androidplatform.net` in Firebase Console.
4. Do **not** enable Email/Password registration — Milk Khata uses direct Google Gmail Sign-In only.

## 3. Firestore Rules & Indexes

Deploy rules and composite indexes:

```bash
firebase deploy --only firestore:rules,firestore:indexes
```

Collections protected by `firestore.rules`:
- `users/{userId}` — strictly private owner profile
- `personal_accounts/{accountId}` — strictly owner-only customer accounts
- `personal_transactions/{transactionId}` — strictly owner-only entries
- `groups/{groupId}` — readable by admin & active members
- `group_invites/{groupId}` — **admin-only / server-only** salted `scrypt-v1` password hash vault
- `group_members/{membershipId}` — deterministic `{groupId}_{uid}` key preventing duplicate membership
- `group_accounts/{accountId}` — member-private customers inside a group
- `group_transactions/{transactionId}` — private by default; visible to group reports only when `sharedWithGroup == true`
- `group_activity/{activityId}` — append-only group audit log

## 4. Production Cloud Functions (Group Password Verification)

For serverless Firebase-only hosting (Blaze plan), deploy the prepared Cloud Functions inside `/functions`:

```bash
cd functions
npm install
npm run build
cd ..
firebase deploy --only functions
```

Exported callables:
- `createGroupSecure` — generates unique group ID, hashes password with salted `scrypt-v1`, writes group + admin membership + invite hash atomically.
- `joinGroupWithPassword` — verifies password server-side using `crypto.timingSafeEqual`, prevents duplicates, and assigns `role: 'member'`.
- `rotateGroupPassword` — admin-only password rotation.

## 5. Firebase App Check

1. Open **Firebase Console → App Check**.
2. Register your Web app with **reCAPTCHA Enterprise / v3**.
3. Register your Android app (`com.poran.milkkhata`) with **Play Integrity**.
4. Enforce App Check on Cloud Firestore and Cloud Functions after verifying live traffic.

## 6. Android `google-services.json`

Never commit private service account keys or secrets. When enabling native Firebase Android SDK plugins later:
1. Add Android app `com.poran.milkkhata` in **Firebase Console → Project Settings**.
2. Register your Debug and Release SHA-1 / SHA-256 signing fingerprints.
3. Download `google-services.json` and place it locally at `android/app/google-services.json` (gitignored).
