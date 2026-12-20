import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Load public Firebase config strictly for verifying ID token audience/issuer
interface FirebaseWebConfig {
  projectId?: string;
  apiKey?: string;
}

function loadFirebaseConfig(): FirebaseWebConfig {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseWebConfig;
    }
  } catch (err) {
    console.warn('[MilkKhata] Could not read firebase-applet-config.json:', err);
  }
  return {};
}

const fbConfig = loadFirebaseConfig();
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || fbConfig.projectId || '';

// ---- Security Helpers: scrypt Password Hashing (Never Plaintext) ----
const SCRYPT_KEYLEN = 64;
const SCRYPT_COST = { N: 16384, r: 8, p: 1 };

export function hashGroupPassword(plainPassword: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(plainPassword, salt, SCRYPT_KEYLEN, SCRYPT_COST, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`scrypt-v1$${salt}$${derivedKey.toString('hex')}`);
    });
  });
}

export function verifyGroupPassword(plainPassword: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (!plainPassword || !storedHash || typeof storedHash !== 'string') {
      resolve(false);
      return;
    }
    const parts = storedHash.split('$');
    if (parts.length !== 3 || parts[0] !== 'scrypt-v1') {
      resolve(false);
      return;
    }
    const [, salt, hashHex] = parts;
    if (!salt || !hashHex) {
      resolve(false);
      return;
    }
    crypto.scrypt(plainPassword, salt, SCRYPT_KEYLEN, SCRYPT_COST, (err, derivedKey) => {
      if (err) return resolve(false);
      try {
        const expected = Buffer.from(hashHex, 'hex');
        if (expected.length !== derivedKey.length) return resolve(false);
        resolve(crypto.timingSafeEqual(expected, derivedKey));
      } catch {
        resolve(false);
      }
    });
  });
}

// ---- Cryptographic Firebase ID Token Verification (No Admin IAM Required) ----
interface VerifiedUser {
  uid: string;
  email: string;
  name: string;
  photoUrl: string;
  emailVerified: boolean;
}

let cachedCerts: Record<string, string> | null = null;
let certsExpiresAt = 0;

async function getGoogleSecureTokenCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && now < certsExpiresAt) {
    return cachedCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Failed to load Google public signing certificates');
  }
  const cc = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cc.match(/max-age=(\d+)/);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  cachedCerts = (await resp.json()) as Record<string, string>;
  certsExpiresAt = now + Math.max(ttlMs - 60_000, 60_000);
  return cachedCerts;
}

function decodeBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedUser> {
  const segments = idToken.split('.');
  if (segments.length !== 3) {
    throw new Error('Malformed authentication token');
  }
  const [headerB64, payloadB64, sigB64] = segments;
  const header = JSON.parse(decodeBase64Url(headerB64).toString('utf8')) as {
    alg?: string;
    kid?: string;
  };
  const payload = JSON.parse(decodeBase64Url(payloadB64).toString('utf8')) as {
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token signing algorithm');
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Session expired. Please sign in again.');
  }
  if (!payload.iat || payload.iat > nowSec + 300) {
    throw new Error('Token issued-at timestamp is invalid');
  }
  if (FIREBASE_PROJECT_ID) {
    const expectedIss = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
    if (payload.aud !== FIREBASE_PROJECT_ID || payload.iss !== expectedIss) {
      throw new Error('Token audience or issuer mismatch');
    }
  }
  if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) {
    throw new Error('Missing token subject');
  }

  const certs = await getGoogleSecureTokenCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error('Signing certificate not found');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const isValid = verifier.verify(cert, decodeBase64Url(sigB64));
  if (!isValid) {
    throw new Error('Invalid token signature');
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : '',
    name:
      typeof payload.name === 'string' && payload.name.trim()
        ? payload.name.trim().slice(0, 120)
        : (payload.email || 'Member').split('@')[0],
    photoUrl: typeof payload.picture === 'string' ? payload.picture.slice(0, 500) : '',
    emailVerified: Boolean(payload.email_verified),
  };
}

interface AuthedRequest extends Request {
  authUser?: VerifiedUser;
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
      return;
    }
    const user = await verifyFirebaseIdToken(token);
    if (!user.emailVerified) {
      res.status(403).json({ error: 'Please use a verified Google account.' });
      return;
    }
    req.authUser = user;
    next();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unauthorized';
    res.status(401).json({ error: msg });
  }
}

// ---- Rate Limiter for Password Endpoints ----
const joinAttempts = new Map<string, { count: number; resetAt: number }>();

function checkJoinRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = joinAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    joinAttempts.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 8) {
    return false;
  }
  entry.count += 1;
  return true;
}

// ---- Persistent Server-Side Group Vault (Atomic File Writes, Never Exposed) ----
interface VaultGroup {
  groupId: string;
  groupName: string;
  description: string;
  adminUid: string;
  adminName: string;
  createdAt: string;
  updatedAt: string;
}

interface VaultMember {
  membershipId: string;
  groupId: string;
  uid: string;
  displayName: string;
  email: string;
  photoUrl: string;
  role: 'admin' | 'member';
  status: 'active' | 'removed';
  joinedAt: string;
  updatedAt: string;
}

interface VaultInvite {
  groupId: string;
  secureCredentialHash: string;
  hashAlgorithm: 'scrypt-v1';
  createdAt: string;
  updatedAt: string;
}

interface VaultActivity {
  activityId: string;
  groupId: string;
  actorUid: string;
  actorName: string;
  action: string;
  summary: string;
  createdAt: string;
}

interface VaultState {
  groups: Record<string, VaultGroup>;
  members: Record<string, VaultMember>;
  invites: Record<string, VaultInvite>;
  activity: VaultActivity[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const VAULT_FILE = path.join(DATA_DIR, 'group-vault.json');

function emptyVault(): VaultState {
  return { groups: {}, members: {}, invites: {}, activity: [] };
}

function loadVault(): VaultState {
  try {
    if (!fs.existsSync(VAULT_FILE)) return emptyVault();
    const raw = fs.readFileSync(VAULT_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<VaultState>;
    return {
      groups: parsed.groups && typeof parsed.groups === 'object' ? parsed.groups : {},
      members: parsed.members && typeof parsed.members === 'object' ? parsed.members : {},
      invites: parsed.invites && typeof parsed.invites === 'object' ? parsed.invites : {},
      activity: Array.isArray(parsed.activity) ? parsed.activity : [],
    };
  } catch (err) {
    console.error('[MilkKhata] Vault read error:', err);
    return emptyVault();
  }
}

function saveVault(state: VaultState): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${VAULT_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, VAULT_FILE);
}

const ID_SAFE = /^[a-zA-Z0-9_-]{1,64}$/;

function generateUniqueGroupId(vault: VaultState): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    let suffix = '';
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
    const candidate = `MK-${suffix}`;
    if (!vault.groups[candidate]) return candidate;
  }
  return `MK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function getActiveMemberCount(vault: VaultState, groupId: string): number {
  return Object.values(vault.members).filter((m) => m.groupId === groupId && m.status === 'active')
    .length;
}

function recordActivity(
  vault: VaultState,
  groupId: string,
  actorUid: string,
  actorName: string,
  action: string,
  summary: string
) {
  vault.activity.unshift({
    activityId: `act_${crypto.randomBytes(6).toString('hex')}`,
    groupId,
    actorUid,
    actorName: actorName.slice(0, 120),
    action: action.slice(0, 64),
    summary: summary.slice(0, 300),
    createdAt: new Date().toISOString(),
  });
  if (vault.activity.length > 2000) {
    vault.activity = vault.activity.slice(0, 2000);
  }
}

// ---- API Routes ----
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'Milk Khata API',
    studio: 'Poran Studio',
    hashing: 'scrypt-v1',
    firebaseProjectConfigured: Boolean(FIREBASE_PROJECT_ID),
  });
});

// Create a group securely with salted scrypt password hash
app.post('/api/groups/create', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const groupName = typeof req.body?.groupName === 'string' ? req.body.groupName.trim() : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 500) : '';
    const adminName =
      typeof req.body?.adminName === 'string' && req.body.adminName.trim()
        ? req.body.adminName.trim().slice(0, 120)
        : user.name;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (groupName.length < 2 || groupName.length > 120) {
      res.status(400).json({ error: 'Group name must be between 2 and 120 characters.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Group password must be at least 6 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const vault = loadVault();
    const groupId = generateUniqueGroupId(vault);
    const now = new Date().toISOString();
    const secureCredentialHash = await hashGroupPassword(password);

    const group: VaultGroup = {
      groupId,
      groupName,
      description,
      adminUid: user.uid,
      adminName,
      createdAt: now,
      updatedAt: now,
    };

    const membershipId = `${groupId}_${user.uid}`;
    const membership: VaultMember = {
      membershipId,
      groupId,
      uid: user.uid,
      displayName: adminName,
      email: user.email,
      photoUrl: user.photoUrl,
      role: 'admin',
      status: 'active',
      joinedAt: now,
      updatedAt: now,
    };

    vault.groups[groupId] = group;
    vault.members[membershipId] = membership;
    vault.invites[groupId] = {
      groupId,
      secureCredentialHash,
      hashAlgorithm: 'scrypt-v1',
      createdAt: now,
      updatedAt: now,
    };
    recordActivity(vault, groupId, user.uid, adminName, 'group_created', `Created group "${groupName}" (${groupId})`);
    saveVault(vault);

    res.status(201).json({
      group: { ...group, memberCount: 1 },
      membership,
    });
  } catch (err) {
    console.error('[MilkKhata] Create group error:', err);
    res.status(500).json({ error: 'Failed to create group. Please try again.' });
  }
});

// Verify password server-side and join an existing group
app.post('/api/groups/join', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const groupId =
      typeof req.body?.groupId === 'string' ? req.body.groupId.trim().toUpperCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!checkJoinRateLimit(`${user.uid}:${req.ip}`)) {
      res.status(429).json({ error: 'Too many join attempts. Please wait a minute and try again.' });
      return;
    }

    if (!groupId || !ID_SAFE.test(groupId)) {
      res.status(400).json({ error: 'Please enter a valid Group ID (for example, MK-7X4K2P).' });
      return;
    }
    if (!password) {
      res.status(400).json({ error: 'Please enter the group password.' });
      return;
    }

    const vault = loadVault();
    const group = vault.groups[groupId];
    const invite = vault.invites[groupId];
    if (!group || !invite) {
      res.status(404).json({ error: 'Group not found. Double-check the Group ID and try again.' });
      return;
    }

    const membershipId = `${groupId}_${user.uid}`;
    const existingMember = vault.members[membershipId];
    if (existingMember && existingMember.status === 'active') {
      res.status(409).json({ error: 'You are already an active member of this group.' });
      return;
    }

    const passwordOk = await verifyGroupPassword(password, invite.secureCredentialHash);
    if (!passwordOk) {
      res.status(403).json({ error: 'Incorrect group password. Please check with the group admin.' });
      return;
    }

    const now = new Date().toISOString();
    const membership: VaultMember = {
      membershipId,
      groupId,
      uid: user.uid,
      displayName: user.name,
      email: user.email,
      photoUrl: user.photoUrl,
      role: 'member',
      status: 'active',
      joinedAt: existingMember ? existingMember.joinedAt : now,
      updatedAt: now,
    };

    vault.members[membershipId] = membership;
    recordActivity(vault, groupId, user.uid, user.name, 'member_joined', `${user.name} joined the group`);
    saveVault(vault);

    res.json({
      group: { ...group, memberCount: getActiveMemberCount(vault, groupId) },
      membership,
    });
  } catch (err) {
    console.error('[MilkKhata] Join group error:', err);
    res.status(500).json({ error: 'Unable to verify group credentials right now.' });
  }
});

// List authenticated user's groups (admin + joined member groups)
app.get('/api/groups/mine', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.authUser!;
  const vault = loadVault();
  const mine = Object.values(vault.members)
    .filter((m) => m.uid === user.uid && m.status === 'active')
    .map((m) => {
      const group = vault.groups[m.groupId];
      if (!group) return null;
      return {
        ...group,
        memberCount: getActiveMemberCount(vault, m.groupId),
        myRole: m.role,
        joinedAt: m.joinedAt,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  res.json({ groups: mine });
});

// List members of a group (member/admin only; masks ordinary member emails from non-admins)
app.get('/api/groups/:groupId/members', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.authUser!;
  const groupId = String(req.params.groupId || '').trim().toUpperCase();
  if (!ID_SAFE.test(groupId)) {
    res.status(400).json({ error: 'Invalid Group ID.' });
    return;
  }

  const vault = loadVault();
  const group = vault.groups[groupId];
  if (!group) {
    res.status(404).json({ error: 'Group not found.' });
    return;
  }

  const callerMember = vault.members[`${groupId}_${user.uid}`];
  const isAdmin = group.adminUid === user.uid;
  if (!isAdmin && (!callerMember || callerMember.status !== 'active')) {
    res.status(403).json({ error: 'You do not have access to this group.' });
    return;
  }

  const members = Object.values(vault.members)
    .filter((m) => m.groupId === groupId && m.status === 'active')
    .map((m) => ({
      membershipId: m.membershipId,
      groupId: m.groupId,
      uid: m.uid,
      displayName: m.displayName,
      email: isAdmin || m.uid === user.uid ? m.email : '',
      photoUrl: m.photoUrl,
      role: m.role,
      status: m.status,
      joinedAt: m.joinedAt,
    }))
    .sort((a, b) => {
      if (a.role === b.role) return a.joinedAt.localeCompare(b.joinedAt);
      return a.role === 'admin' ? -1 : 1;
    });

  res.json({ members, isAdmin });
});

// Rotate or update group password (admin-only)
app.post('/api/groups/:groupId/rotate-password', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const groupId = String(req.params.groupId || '').trim().toUpperCase();
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!ID_SAFE.test(groupId)) {
      res.status(400).json({ error: 'Invalid Group ID.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const vault = loadVault();
    const group = vault.groups[groupId];
    if (!group) {
      res.status(404).json({ error: 'Group not found.' });
      return;
    }
    if (group.adminUid !== user.uid) {
      res.status(403).json({ error: 'Only the group administrator can change the password.' });
      return;
    }

    const now = new Date().toISOString();
    vault.invites[groupId] = {
      groupId,
      secureCredentialHash: await hashGroupPassword(newPassword),
      hashAlgorithm: 'scrypt-v1',
      createdAt: vault.invites[groupId]?.createdAt || now,
      updatedAt: now,
    };
    group.updatedAt = now;
    recordActivity(vault, groupId, user.uid, user.name, 'password_rotated', 'Group join password was updated');
    saveVault(vault);

    res.json({ ok: true, updatedAt: now });
  } catch (err) {
    console.error('[MilkKhata] Rotate password error:', err);
    res.status(500).json({ error: 'Failed to update group password.' });
  }
});

// Remove member (admin-only) or leave group (self)
app.delete(
  '/api/groups/:groupId/members/:targetUid',
  requireAuth,
  (req: AuthedRequest, res: Response) => {
    const user = req.authUser!;
    const groupId = String(req.params.groupId || '').trim().toUpperCase();
    const targetUid = String(req.params.targetUid || '').trim();
    if (!ID_SAFE.test(groupId) || !targetUid) {
      res.status(400).json({ error: 'Invalid request parameters.' });
      return;
    }

    const vault = loadVault();
    const group = vault.groups[groupId];
    if (!group) {
      res.status(404).json({ error: 'Group not found.' });
      return;
    }

    const isAdmin = group.adminUid === user.uid;
    const isSelf = user.uid === targetUid;
    if (!isAdmin && !isSelf) {
      res.status(403).json({ error: 'Only the group administrator can remove other members.' });
      return;
    }
    if (targetUid === group.adminUid) {
      res.status(400).json({ error: 'The group administrator cannot be removed from the group.' });
      return;
    }

    const key = `${groupId}_${targetUid}`;
    const target = vault.members[key];
    if (!target || target.status !== 'active') {
      res.status(404).json({ error: 'Member not found in this group.' });
      return;
    }

    target.status = 'removed';
    target.updatedAt = new Date().toISOString();
    recordActivity(
      vault,
      groupId,
      user.uid,
      user.name,
      isSelf ? 'member_left' : 'member_removed',
      isSelf ? `${target.displayName} left the group` : `${user.name} removed ${target.displayName}`
    );
    saveVault(vault);

    res.json({ ok: true, memberCount: getActiveMemberCount(vault, groupId) });
  }
);

// Group activity log (active members & admin)
app.get('/api/groups/:groupId/activity', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.authUser!;
  const groupId = String(req.params.groupId || '').trim().toUpperCase();
  const vault = loadVault();
  const group = vault.groups[groupId];
  if (!group) {
    res.status(404).json({ error: 'Group not found.' });
    return;
  }
  const member = vault.members[`${groupId}_${user.uid}`];
  if (group.adminUid !== user.uid && (!member || member.status !== 'active')) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  const activity = vault.activity.filter((a) => a.groupId === groupId).slice(0, 60);
  res.json({ activity });
});

app.post('/api/groups/:groupId/activity', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.authUser!;
  const groupId = String(req.params.groupId || '').trim().toUpperCase();
  const action = typeof req.body?.action === 'string' ? req.body.action.trim().slice(0, 64) : 'entry';
  const summary = typeof req.body?.summary === 'string' ? req.body.summary.trim().slice(0, 300) : '';
  if (!summary) {
    res.status(400).json({ error: 'Activity summary is required.' });
    return;
  }
  const vault = loadVault();
  const group = vault.groups[groupId];
  if (!group) {
    res.status(404).json({ error: 'Group not found.' });
    return;
  }
  const member = vault.members[`${groupId}_${user.uid}`];
  if (group.adminUid !== user.uid && (!member || member.status !== 'active')) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }
  recordActivity(vault, groupId, user.uid, user.name, action, summary);
  saveVault(vault);
  res.status(201).json({ ok: true });
});

// Utility hash endpoint for Cloud-only invite preparation (never returns plaintext)
app.post('/api/groups/hash-password', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Group password must be between 6 and 128 characters.' });
      return;
    }
    const secureCredentialHash = await hashGroupPassword(password);
    res.json({ secureCredentialHash, hashAlgorithm: 'scrypt-v1' });
  } catch (err) {
    console.error('[MilkKhata] Hash error:', err);
    res.status(500).json({ error: 'Failed to hash password.' });
  }
});

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Milk Khata (Poran Studio) server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Milk Khata server:', err);
  process.exit(1);
});
