import * as admin from 'firebase-admin';
import * as crypto from 'crypto';
import { onCall, HttpsError } from 'firebase-functions/v2/https';

admin.initializeApp();
const db = admin.firestore();

const SCRYPT_KEYLEN = 64;
const SCRYPT_COST = { N: 16384, r: 8, p: 1 };

function hashPassword(plain: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(plain, salt, SCRYPT_KEYLEN, SCRYPT_COST, (err, derived) => {
      if (err) return reject(err);
      resolve(`scrypt-v1$${salt}$${derived.toString('hex')}`);
    });
  });
}

function verifyPassword(plain: string, stored: string): Promise<boolean> {
  return new Promise((resolve) => {
    const parts = stored.split('$');
    if (parts.length !== 3 || parts[0] !== 'scrypt-v1') return resolve(false);
    const [, salt, hashHex] = parts;
    crypto.scrypt(plain, salt, SCRYPT_KEYLEN, SCRYPT_COST, (err, derived) => {
      if (err) return resolve(false);
      try {
        const expected = Buffer.from(hashHex, 'hex');
        resolve(expected.length === derived.length && crypto.timingSafeEqual(expected, derived));
      } catch {
        resolve(false);
      }
    });
  });
}

function generateGroupId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i++) suffix += alphabet[bytes[i] % alphabet.length];
  return `MK-${suffix}`;
}

function requireVerifiedAuth(auth: { uid: string; token: Record<string, unknown> } | undefined) {
  if (!auth?.uid) {
    throw new HttpsError('unauthenticated', 'Please sign in with Google first.');
  }
  if (auth.token.email_verified !== true) {
    throw new HttpsError('permission-denied', 'A verified Google email is required.');
  }
  return auth;
}

export const createGroupSecure = onCall({ enforceAppCheck: true }, async (request) => {
  const auth = requireVerifiedAuth(request.auth);
  const groupName = String(request.data?.groupName || '').trim();
  const description = String(request.data?.description || '').trim().slice(0, 500);
  const adminName = String(request.data?.adminName || auth.token.name || 'Admin').trim().slice(0, 120);
  const password = String(request.data?.password || '');
  const confirmPassword = String(request.data?.confirmPassword || '');

  if (groupName.length < 2 || groupName.length > 120) {
    throw new HttpsError('invalid-argument', 'Group name must be 2 to 120 characters.');
  }
  if (password.length < 6 || password.length > 128) {
    throw new HttpsError('invalid-argument', 'Password must be at least 6 characters.');
  }
  if (password !== confirmPassword) {
    throw new HttpsError('invalid-argument', 'Passwords do not match.');
  }

  const groupId = generateGroupId();
  const secureCredentialHash = await hashPassword(password);
  const now = admin.firestore.FieldValue.serverTimestamp();
  const membershipId = `${groupId}_${auth.uid}`;

  const batch = db.batch();
  batch.set(db.collection('groups').doc(groupId), {
    groupId,
    groupName,
    description,
    adminUid: auth.uid,
    adminName,
    memberCount: 1,
    createdAt: now,
    updatedAt: now,
  });
  batch.set(db.collection('group_invites').doc(groupId), {
    groupId,
    secureCredentialHash,
    hashAlgorithm: 'scrypt-v1',
    createdAt: now,
    updatedAt: now,
  });
  batch.set(db.collection('group_members').doc(membershipId), {
    membershipId,
    groupId,
    uid: auth.uid,
    displayName: adminName,
    email: String(auth.token.email || ''),
    photoUrl: String(auth.token.picture || ''),
    role: 'admin',
    status: 'active',
    joinedAt: now,
    updatedAt: now,
  });
  await batch.commit();

  return { groupId, groupName, adminUid: auth.uid, adminName, memberCount: 1 };
});

export const joinGroupWithPassword = onCall({ enforceAppCheck: true }, async (request) => {
  const auth = requireVerifiedAuth(request.auth);
  const groupId = String(request.data?.groupId || '').trim().toUpperCase();
  const password = String(request.data?.password || '');

  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(groupId) || !password) {
    throw new HttpsError('invalid-argument', 'Valid Group ID and password are required.');
  }

  const groupRef = db.collection('groups').doc(groupId);
  const inviteRef = db.collection('group_invites').doc(groupId);
  const membershipId = `${groupId}_${auth.uid}`;
  const memberRef = db.collection('group_members').doc(membershipId);

  const [groupSnap, inviteSnap, memberSnap] = await Promise.all([
    groupRef.get(),
    inviteRef.get(),
    memberRef.get(),
  ]);

  if (!groupSnap.exists || !inviteSnap.exists) {
    throw new HttpsError('not-found', 'Group not found.');
  }
  if (memberSnap.exists && memberSnap.data()?.status === 'active') {
    throw new HttpsError('already-exists', 'You are already a member of this group.');
  }

  const hash = String(inviteSnap.data()?.secureCredentialHash || '');
  const valid = await verifyPassword(password, hash);
  if (!valid) {
    throw new HttpsError('permission-denied', 'Incorrect group password.');
  }

  const now = admin.firestore.FieldValue.serverTimestamp();
  const batch = db.batch();
  batch.set(memberRef, {
    membershipId,
    groupId,
    uid: auth.uid,
    displayName: String(auth.token.name || auth.token.email || 'Member').slice(0, 120),
    email: String(auth.token.email || ''),
    photoUrl: String(auth.token.picture || ''),
    role: 'member',
    status: 'active',
    joinedAt: now,
    updatedAt: now,
  });
  batch.update(groupRef, {
    memberCount: admin.firestore.FieldValue.increment(1),
    updatedAt: now,
  });
  await batch.commit();

  return { ok: true, groupId, role: 'member' };
});

export const rotateGroupPassword = onCall({ enforceAppCheck: true }, async (request) => {
  const auth = requireVerifiedAuth(request.auth);
  const groupId = String(request.data?.groupId || '').trim().toUpperCase();
  const newPassword = String(request.data?.newPassword || '');
  if (newPassword.length < 6 || newPassword.length > 128) {
    throw new HttpsError('invalid-argument', 'Password must be at least 6 characters.');
  }

  const groupSnap = await db.collection('groups').doc(groupId).get();
  if (!groupSnap.exists) {
    throw new HttpsError('not-found', 'Group not found.');
  }
  if (groupSnap.data()?.adminUid !== auth.uid) {
    throw new HttpsError('permission-denied', 'Only the group admin can rotate the password.');
  }

  const secureCredentialHash = await hashPassword(newPassword);
  await db.collection('group_invites').doc(groupId).update({
    secureCredentialHash,
    hashAlgorithm: 'scrypt-v1',
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });
  return { ok: true };
});
