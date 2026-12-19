import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { NextFunction, Request, Response } from 'express';
import {
  INITIAL_HISTORY,
  INITIAL_MENU,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_SLOTS,
} from './src/data/initialData';
import {
  AdminUser,
  CanteenNotification,
  CanteenOrder,
  DietType,
  FoodCategory,
  MenuItem,
  OrderHistoryEntry,
  OrderItemLine,
  PickupSlot,
  QueueBoardEntry,
  StudentRosterRecord,
  StudentUser,
} from './src/types/canteen';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'canteen-store.json');
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const SETUP_SESSION_TTL_MS = 1000 * 60 * 15; // 15 minutes
const LOGIN_WINDOW_MS = 1000 * 60 * 5; // 5 minutes
const MAX_LOGIN_ATTEMPTS = 10;

// Ephemeral CSPRNG fallback keeps signing keys strictly out of source code.
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const ENV_ADMIN_PASSCODE = (process.env.CANTEEN_ADMIN_PASSCODE || '').trim();
const ENV_DEFAULT_STUDENT_PW = (process.env.TIU_DEFAULT_STUDENT_PASSWORD || '').trim();

const VALID_CATEGORIES = new Set<FoodCategory>([
  'Breakfast',
  'Snacks',
  'Fast Food',
  'Meals',
  'Beverages',
]);

const VALID_DIETS = new Set<DietType>(['veg', 'non-veg']);

interface StoredAdmin {
  username: string;
  displayName: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredStudent {
  collegeId: string;
  canonicalId: string;
  name: string;
  department: string;
  batch: string;
  passwordHash: string | null;
  mustChangePassword: boolean;
  passwordUpdatedAt: string | null;
  reservedSlotId: string | null;
  createdAt: string;
}

interface StoreData {
  admin: StoredAdmin | null;
  defaultStudentPasswordHash: string | null;
  students: StoredStudent[];
  menu: MenuItem[];
  slots: PickupSlot[];
  orders: CanteenOrder[];
  history: OrderHistoryEntry[];
  dailySales: number;
  ordersServed: number;
  kitchenOpen: boolean;
  campusBlock: string;
  notifications: CanteenNotification[];
}

interface SessionRecord {
  jti: string;
  role: 'student' | 'admin';
  scope: 'full' | 'password_setup';
  subject: string; // canonicalId for student, username for admin
  expiresAt: number;
}

// Active sessions tracked in memory for instant revocation on logout/reset.
const activeSessions = new Map<string, SessionRecord>();
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function canonicalizeCollegeId(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function isValidCollegeIdFormat(raw: string): boolean {
  const cleaned = raw.trim().toUpperCase();
  if (!/^TIU[A-Z0-9/-]{4,20}$/.test(cleaned)) return false;
  const canonical = canonicalizeCollegeId(cleaned);
  return canonical.startsWith('TIU') && canonical.length >= 7 && canonical.length <= 20;
}

function formatDisplayCollegeId(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function safeTimingEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'utf8');
  const bBuf = Buffer.from(b, 'utf8');
  if (aBuf.length !== bBuf.length) {
    crypto.timingSafeEqual(aBuf, aBuf);
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

async function verifyPassword(password: string, storedHash: string | null): Promise<boolean> {
  if (!storedHash || !storedHash.startsWith('scrypt$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = await new Promise<Buffer>((resolve, reject) => {
      crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => {
        if (err) reject(err);
        else resolve(key);
      });
    });
    const expected = Buffer.from(keyHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function validateStrongPassword(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (password.length > 72) {
    return 'Password must be 72 characters or fewer.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include both letters and numbers.';
  }
  return null;
}

function createInitialStudents(): StoredStudent[] {
  const now = new Date().toISOString();
  const seeds = [
    { collegeId: 'TIU/2026/CSE/001', name: 'Aarav Sen', department: 'CSE', batch: '2026' },
    { collegeId: 'TIU/2026/CSE/014', name: 'Ananya Roy', department: 'CSE', batch: '2026' },
    { collegeId: 'TIU/2026/IT/022', name: 'Sourav Mukherjee', department: 'IT', batch: '2026' },
    { collegeId: 'TIU/2026/ECE/009', name: 'Debjit Ghosh', department: 'ECE', batch: '2026' },
    { collegeId: 'TIU/2026/BBA/018', name: 'Sneha Das', department: 'BBA', batch: '2026' },
  ];
  return seeds.map((s) => ({
    collegeId: s.collegeId,
    canonicalId: canonicalizeCollegeId(s.collegeId),
    name: s.name,
    department: s.department,
    batch: s.batch,
    passwordHash: null,
    mustChangePassword: true,
    passwordUpdatedAt: null,
    reservedSlotId: null,
    createdAt: now,
  }));
}

function createInitialStore(): StoreData {
  const initialOrders: CanteenOrder[] = INITIAL_ORDERS.map((o) => {
    const ownerMap: Record<string, string> = {
      'Sourav Mukherjee': 'TIU2026IT022',
      'Ananya Roy': 'TIU2026CSE014',
      'Debjit Ghosh': 'TIU2026ECE009',
      'Sneha Das': 'TIU2026BBA018',
    };
    return {
      ...o,
      studentCollegeId: ownerMap[o.student] || 'TIU2026CSE001',
    };
  });

  const initialHistory: OrderHistoryEntry[] = INITIAL_HISTORY.map((h) => ({
    ...h,
    studentCollegeId: 'TIU2026CSE001',
  }));

  const initialNotifications: CanteenNotification[] = INITIAL_NOTIFICATIONS.map((n) => ({
    ...n,
    recipientCollegeId: n.id === 'notif-2' ? 'TIU2026ECE009' : 'ALL',
  }));

  return {
    admin: null,
    defaultStudentPasswordHash: null,
    students: createInitialStudents(),
    menu: INITIAL_MENU.map((m) => ({ ...m })),
    slots: INITIAL_SLOTS.map((s) => ({ ...s })),
    orders: initialOrders,
    history: initialHistory,
    dailySales: 12480,
    ordersServed: 142,
    kitchenOpen: true,
    campusBlock: 'Main Campus Canteen',
    notifications: initialNotifications,
  };
}

function saveStore(data: StoreData): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

function loadStore(): StoreData {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as Partial<StoreData>;
      if (Array.isArray(parsed.menu) && Array.isArray(parsed.slots) && Array.isArray(parsed.students)) {
        return {
          admin: parsed.admin || null,
          defaultStudentPasswordHash: parsed.defaultStudentPasswordHash || null,
          students: parsed.students,
          menu: parsed.menu,
          slots: parsed.slots,
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
          history: Array.isArray(parsed.history) ? parsed.history : [],
          dailySales: typeof parsed.dailySales === 'number' ? parsed.dailySales : 0,
          ordersServed: typeof parsed.ordersServed === 'number' ? parsed.ordersServed : 0,
          kitchenOpen: parsed.kitchenOpen !== undefined ? Boolean(parsed.kitchenOpen) : true,
          campusBlock: typeof parsed.campusBlock === 'string' ? parsed.campusBlock : 'Main Campus Canteen',
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        };
      }
    }
  } catch (err) {
    console.error('Failed to read store file; initializing fresh canteen store:', err);
  }
  const fresh = createInitialStore();
  saveStore(fresh);
  return fresh;
}

const store: StoreData = loadStore();

function signToken(record: SessionRecord): string {
  const payload = Buffer.from(
    JSON.stringify({
      jti: record.jti,
      role: record.role,
      scope: record.scope,
      sub: record.subject,
      exp: record.expiresAt,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function issueSession(
  role: 'student' | 'admin',
  subject: string,
  scope: 'full' | 'password_setup'
): string {
  const jti = crypto.randomBytes(18).toString('base64url');
  const ttl = scope === 'password_setup' ? SETUP_SESSION_TTL_MS : SESSION_TTL_MS;
  const record: SessionRecord = {
    jti,
    role,
    scope,
    subject,
    expiresAt: Date.now() + ttl,
  };
  activeSessions.set(jti, record);
  return signToken(record);
}

function revokeSubjectSessions(role: 'student' | 'admin', subject: string): void {
  for (const [jti, rec] of activeSessions.entries()) {
    if (rec.role === role && rec.subject === subject) {
      activeSessions.delete(jti);
    }
  }
}

function verifyBearerToken(authHeader: string | undefined): SessionRecord | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!safeTimingEqual(sig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      jti?: string;
      exp?: number;
    };
    if (!decoded.jti || !decoded.exp) return null;
    const record = activeSessions.get(decoded.jti);
    if (!record) return null;
    if (Date.now() > record.expiresAt) {
      activeSessions.delete(decoded.jti);
      return null;
    }
    return record;
  } catch {
    return null;
  }
}

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

function clearRateLimit(key: string): void {
  loginAttempts.delete(key);
}

function toPublicStudent(s: StoredStudent): StudentUser {
  return {
    role: 'student',
    collegeId: s.collegeId,
    canonicalId: s.canonicalId,
    name: s.name,
    department: s.department,
    batch: s.batch,
    mustChangePassword: s.mustChangePassword,
    reservedSlotId: s.reservedSlotId,
  };
}

function toRosterRecord(s: StoredStudent): StudentRosterRecord {
  return {
    collegeId: s.collegeId,
    canonicalId: s.canonicalId,
    name: s.name,
    department: s.department,
    batch: s.batch,
    mustChangePassword: s.mustChangePassword,
    passwordUpdatedAt: s.passwordUpdatedAt,
    createdAt: s.createdAt,
  };
}

function toPublicAdmin(): AdminUser {
  if (store.admin) {
    return {
      role: 'admin',
      username: store.admin.username,
      displayName: store.admin.displayName,
    };
  }
  return {
    role: 'admin',
    username: 'admin',
    displayName: 'Canteen Operator',
  };
}

function isAdminInitialized(): boolean {
  return Boolean(ENV_ADMIN_PASSCODE) || store.admin !== null;
}

function isDefaultPasswordConfigured(): boolean {
  return Boolean(ENV_DEFAULT_STUDENT_PW) || store.defaultStudentPasswordHash !== null;
}

async function verifyDefaultStudentPassword(candidate: string): Promise<boolean> {
  if (ENV_DEFAULT_STUDENT_PW) {
    return safeTimingEqual(candidate, ENV_DEFAULT_STUDENT_PW);
  }
  return verifyPassword(candidate, store.defaultStudentPasswordHash);
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function addNotification(
  n: Omit<CanteenNotification, 'id' | 'time' | 'read'>
): void {
  store.notifications.unshift({
    ...n,
    id: `notif-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    time: formatTimeNow(),
    read: false,
  });
  if (store.notifications.length > 50) {
    store.notifications = store.notifications.slice(0, 50);
  }
}

function buildQueueBoard(viewerCanonicalId: string | null): QueueBoardEntry[] {
  return store.orders.map((order, idx) => ({
    id: order.id,
    position: idx + 1,
    slotTime: order.slotTime,
    counter: order.counter,
    status: order.status,
    prepMins: order.prepMins,
    isMine: Boolean(viewerCanonicalId && order.studentCollegeId === viewerCanonicalId),
  }));
}

interface AuthedRequest extends Request {
  session?: SessionRecord;
}

function requireAuth(allowSetupScope = false) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const session = verifyBearerToken(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    if (!allowSetupScope && session.scope !== 'full') {
      res.status(403).json({
        error: 'Please set your personal password before accessing the canteen portal.',
      });
      return;
    }
    req.session = session;
    next();
  };
}

function requireRole(role: 'student' | 'admin', allowSetupScope = false) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    requireAuth(allowSetupScope)(req, res, () => {
      if (req.session?.role !== role) {
        res.status(403).json({ error: 'You do not have permission for this action.' });
        return;
      }
      next();
    });
  };
}

function buildClientState(session: SessionRecord) {
  if (session.role === 'admin') {
    return {
      role: 'admin' as const,
      menu: store.menu,
      slots: store.slots,
      kitchenOpen: store.kitchenOpen,
      campusBlock: store.campusBlock,
      notifications: store.notifications.filter(
        (n) => !n.recipientCollegeId || n.recipientCollegeId === 'ALL' || n.recipientCollegeId === 'ADMIN'
      ),
      orders: store.orders,
      queueBoard: buildQueueBoard(null),
      history: store.history,
      reservedSlotId: null,
      dailySales: store.dailySales,
      ordersServed: store.ordersServed,
      students: store.students.map(toRosterRecord),
      defaultPasswordConfigured: isDefaultPasswordConfigured(),
    };
  }

  const student = store.students.find((s) => s.canonicalId === session.subject);
  const myOrders = store.orders.filter((o) => o.studentCollegeId === session.subject);
  const myHistory = store.history.filter((h) => h.studentCollegeId === session.subject);
  const myNotifications = store.notifications.filter(
    (n) => !n.recipientCollegeId || n.recipientCollegeId === 'ALL' || n.recipientCollegeId === session.subject
  );

  return {
    role: 'student' as const,
    menu: store.menu,
    slots: store.slots,
    kitchenOpen: store.kitchenOpen,
    campusBlock: store.campusBlock,
    notifications: myNotifications,
    orders: myOrders,
    queueBoard: buildQueueBoard(session.subject),
    history: myHistory,
    reservedSlotId: student?.reservedSlotId || null,
  };
}

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    next();
  });

  // --- Auth Status & Bootstrap ---
  app.get('/api/auth/status', (_req, res) => {
    res.json({
      adminInitialized: isAdminInitialized(),
      defaultPasswordConfigured: isDefaultPasswordConfigured(),
      envAdminActive: Boolean(ENV_ADMIN_PASSCODE),
    });
  });

  // One-time bootstrap route locked permanently once an admin hash exists or env passcode is configured.
  app.post('/api/auth/admin/setup', async (req, res) => {
    if (isAdminInitialized()) {
      res.status(409).json({
        error: 'Canteen administrator setup is already completed. Please sign in.',
      });
      return;
    }

    const rateKey = `admin-setup:${req.ip || 'local'}`;
    if (!checkRateLimit(rateKey)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }

    const username = sanitizeText(req.body?.username, 32).toLowerCase() || 'admin';
    const displayName = sanitizeText(req.body?.displayName, 60) || 'Canteen Operator';
    const adminPassword = typeof req.body?.adminPassword === 'string' ? req.body.adminPassword : '';
    const defaultStudentPassword =
      typeof req.body?.defaultStudentPassword === 'string'
        ? req.body.defaultStudentPassword
        : '';

    if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      res.status(400).json({
        error: 'Admin username must be 3–32 characters using letters, numbers, dots, or hyphens.',
      });
      return;
    }

    const adminPwErr = validateStrongPassword(adminPassword);
    if (adminPwErr) {
      res.status(400).json({ error: `Admin password: ${adminPwErr}` });
      return;
    }

    if (!ENV_DEFAULT_STUDENT_PW) {
      if (defaultStudentPassword.length < 6 || defaultStudentPassword.length > 72) {
        res.status(400).json({
          error: 'Campus default student password must be between 6 and 72 characters.',
        });
        return;
      }
      if (safeTimingEqual(defaultStudentPassword, adminPassword)) {
        res.status(400).json({
          error: 'Default student password must be different from your admin password.',
        });
        return;
      }
    }

    const adminHash = await hashPassword(adminPassword);
    const defaultPwHash = ENV_DEFAULT_STUDENT_PW
      ? null
      : await hashPassword(defaultStudentPassword);

    // Double check lock before writing atomically
    if (store.admin !== null) {
      res.status(409).json({ error: 'Canteen administrator setup is already completed.' });
      return;
    }

    store.admin = {
      username,
      displayName,
      passwordHash: adminHash,
      createdAt: new Date().toISOString(),
    };
    if (defaultPwHash) {
      store.defaultStudentPasswordHash = defaultPwHash;
    }
    saveStore(store);

    const token = issueSession('admin', username, 'full');
    res.status(201).json({
      token,
      user: toPublicAdmin(),
    });
  });

  // --- Admin Sign-In ---
  app.post('/api/auth/admin/login', async (req, res) => {
    const rateKey = `admin-login:${req.ip || 'local'}`;
    if (!checkRateLimit(rateKey)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a few minutes.' });
      return;
    }

    if (!isAdminInitialized()) {
      res.status(409).json({
        error: 'Canteen admin has not been set up yet. Complete first-time setup first.',
      });
      return;
    }

    const username = sanitizeText(req.body?.username, 32).toLowerCase() || 'admin';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!password) {
      res.status(400).json({ error: 'Please enter the canteen admin password.' });
      return;
    }

    let ok = false;
    if (ENV_ADMIN_PASSCODE) {
      ok = safeTimingEqual(password, ENV_ADMIN_PASSCODE);
    } else if (store.admin) {
      const userMatches = safeTimingEqual(username, store.admin.username);
      const pwMatches = await verifyPassword(password, store.admin.passwordHash);
      ok = userMatches && pwMatches;
    }

    if (!ok) {
      res.status(401).json({ error: 'Invalid canteen operator credentials.' });
      return;
    }

    clearRateLimit(rateKey);
    const adminUser = toPublicAdmin();
    const token = issueSession('admin', adminUser.username, 'full');
    res.json({ token, user: adminUser });
  });

  // --- Student Sign-In (TIU College ID + Default or Personal Password) ---
  app.post('/api/auth/student/login', async (req, res) => {
    const rawId = typeof req.body?.collegeId === 'string' ? req.body.collegeId : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const rateKey = `student-login:${req.ip || 'local'}:${canonicalizeCollegeId(rawId).slice(0, 20)}`;
    if (!checkRateLimit(rateKey)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait 5 minutes and try again.' });
      return;
    }

    if (!isValidCollegeIdFormat(rawId)) {
      res.status(400).json({
        error: 'Only Techno India University College IDs (starting with TIU) are allowed.',
      });
      return;
    }

    if (!password) {
      res.status(400).json({ error: 'Please enter your password.' });
      return;
    }

    const canonical = canonicalizeCollegeId(rawId);
    const student = store.students.find((s) => s.canonicalId === canonical);

    if (!student) {
      res.status(401).json({
        error: 'This College ID is not registered in the Techno India University canteen roster.',
      });
      return;
    }

    if (student.mustChangePassword || !student.passwordHash) {
      if (!isDefaultPasswordConfigured()) {
        res.status(409).json({
          error:
            'The campus default student password has not been configured yet. Please ask the canteen admin to complete initial setup.',
        });
        return;
      }
      const matchesDefault = await verifyDefaultStudentPassword(password);
      if (!matchesDefault) {
        res.status(401).json({
          error: 'Incorrect default password. Check the password issued by your department or canteen admin.',
        });
        return;
      }
      clearRateLimit(rateKey);
      const token = issueSession('student', student.canonicalId, 'password_setup');
      res.json({
        token,
        user: toPublicStudent(student),
        mustChangePassword: true,
      });
      return;
    }

    const matchesPersonal = await verifyPassword(password, student.passwordHash);
    if (!matchesPersonal) {
      res.status(401).json({
        error: 'Incorrect password. If you forgot it, ask the canteen admin to reset it to default.',
      });
      return;
    }

    clearRateLimit(rateKey);
    const token = issueSession('student', student.canonicalId, 'full');
    res.json({
      token,
      user: toPublicStudent(student),
      mustChangePassword: false,
    });
  });

  // --- Student Set / Change Personal Password ---
  app.post('/api/auth/student/set-password', requireRole('student', true), async (req: AuthedRequest, res) => {
    const session = req.session!;
    const student = store.students.find((s) => s.canonicalId === session.subject);
    if (!student) {
      res.status(404).json({ error: 'Student account not found.' });
      return;
    }

    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    const pwErr = validateStrongPassword(newPassword);
    if (pwErr) {
      res.status(400).json({ error: pwErr });
      return;
    }

    if (session.scope === 'full' && !student.mustChangePassword && student.passwordHash) {
      if (!currentPassword) {
        res.status(400).json({ error: 'Please enter your current password.' });
        return;
      }
      const ok = await verifyPassword(currentPassword, student.passwordHash);
      if (!ok) {
        res.status(401).json({ error: 'Current password is incorrect.' });
        return;
      }
      if (safeTimingEqual(currentPassword, newPassword)) {
        res.status(400).json({ error: 'New password must be different from your current password.' });
        return;
      }
    }

    if (isDefaultPasswordConfigured()) {
      const sameAsDefault = await verifyDefaultStudentPassword(newPassword);
      if (sameAsDefault) {
        res.status(400).json({
          error: 'Please choose a personal password different from the campus default password.',
        });
        return;
      }
    }

    student.passwordHash = await hashPassword(newPassword);
    student.mustChangePassword = false;
    student.passwordUpdatedAt = new Date().toISOString();
    saveStore(store);

    revokeSubjectSessions('student', student.canonicalId);
    const freshToken = issueSession('student', student.canonicalId, 'full');

    res.json({
      token: freshToken,
      user: toPublicStudent(student),
      mustChangePassword: false,
    });
  });

  // --- Current Session & Logout ---
  app.get('/api/auth/me', requireAuth(true), (req: AuthedRequest, res) => {
    const session = req.session!;
    if (session.role === 'admin') {
      res.json({ user: toPublicAdmin(), mustChangePassword: false });
      return;
    }
    const student = store.students.find((s) => s.canonicalId === session.subject);
    if (!student) {
      res.status(401).json({ error: 'Student account no longer exists.' });
      return;
    }
    res.json({
      user: toPublicStudent(student),
      mustChangePassword: student.mustChangePassword || session.scope === 'password_setup',
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const session = verifyBearerToken(req.headers.authorization);
    if (session) {
      activeSessions.delete(session.jti);
    }
    res.json({ ok: true });
  });

  // --- Protected Canteen State ---
  app.get('/api/canteen/state', requireAuth(false), (req: AuthedRequest, res) => {
    res.json(buildClientState(req.session!));
  });

  app.post('/api/canteen/notifications/read', requireAuth(false), (req: AuthedRequest, res) => {
    const session = req.session!;
    store.notifications = store.notifications.map((n) => {
      if (session.role === 'admin') {
        if (!n.recipientCollegeId || n.recipientCollegeId === 'ALL' || n.recipientCollegeId === 'ADMIN') {
          return { ...n, read: true };
        }
        return n;
      }
      if (!n.recipientCollegeId || n.recipientCollegeId === 'ALL' || n.recipientCollegeId === session.subject) {
        return { ...n, read: true };
      }
      return n;
    });
    saveStore(store);
    res.json({ ok: true });
  });

  app.patch('/api/canteen/campus-block', requireRole('admin'), (req, res) => {
    const campusBlock = sanitizeText(req.body?.campusBlock, 80);
    if (!campusBlock) {
      res.status(400).json({ error: 'Campus counter name is required.' });
      return;
    }
    store.campusBlock = campusBlock;
    saveStore(store);
    res.json({ campusBlock });
  });

  // --- Student Slot Reservations ---
  app.post('/api/canteen/slots/:slotId/reserve', requireRole('student'), (req: AuthedRequest, res) => {
    const session = req.session!;
    const student = store.students.find((s) => s.canonicalId === session.subject);
    if (!student) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    const slotId = sanitizeText(req.params.slotId, 60);

    if (student.reservedSlotId && student.reservedSlotId !== slotId) {
      const current = store.slots.find((s) => s.id === student.reservedSlotId);
      res.status(409).json({
        error: `Double booking prevented: Release your current slot (${current?.time || ''}) before choosing another.`,
      });
      return;
    }

    if (student.reservedSlotId === slotId) {
      res.json(buildClientState(session));
      return;
    }

    const target = store.slots.find((s) => s.id === slotId);
    if (!target || !target.isOpen || target.booked >= target.max) {
      res.status(409).json({ error: 'This slot is full or closed. Overbooking is blocked.' });
      return;
    }

    target.booked += 1;
    student.reservedSlotId = slotId;
    saveStore(store);
    res.json(buildClientState(session));
  });

  app.delete('/api/canteen/slots/reservation', requireRole('student'), (req: AuthedRequest, res) => {
    const session = req.session!;
    const student = store.students.find((s) => s.canonicalId === session.subject);
    if (!student) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }
    if (student.reservedSlotId) {
      const slot = store.slots.find((s) => s.id === student.reservedSlotId);
      if (slot) {
        slot.booked = Math.max(0, slot.booked - 1);
      }
      student.reservedSlotId = null;
      saveStore(store);
    }
    res.json(buildClientState(session));
  });

  // --- Student Order Placement (Server-Computed Prices & Stock Deduction) ---
  app.post('/api/canteen/orders', requireRole('student'), (req: AuthedRequest, res) => {
    const session = req.session!;
    const student = store.students.find((s) => s.canonicalId === session.subject);
    if (!student) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }

    if (!store.kitchenOpen) {
      res.status(409).json({ error: 'Canteen kitchen is currently closed for orders.' });
      return;
    }

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const requestedSlotId = sanitizeText(req.body?.slotId, 60);
    const paymentMethod: 'UPI' | 'Counter' = req.body?.paymentMethod === 'Counter' ? 'Counter' : 'UPI';
    const taxEnabled = Boolean(req.body?.taxEnabled);

    if (rawItems.length === 0 || rawItems.length > 30) {
      res.status(400).json({ error: 'Please add between 1 and 30 items before placing an order.' });
      return;
    }

    const normalizedQuantities = new Map<number, number>();
    for (const entry of rawItems) {
      const menuId = Number(entry?.menuId);
      const qty = Math.floor(Number(entry?.qty));
      if (!Number.isInteger(menuId) || !Number.isInteger(qty) || qty < 1 || qty > 20) {
        res.status(400).json({ error: 'Invalid cart item or quantity.' });
        return;
      }
      normalizedQuantities.set(menuId, (normalizedQuantities.get(menuId) || 0) + qty);
    }

    const lineItems: OrderItemLine[] = [];
    let subtotal = 0;
    let maxPrepMins = 3;
    let hasHotFood = false;

    for (const [menuId, qty] of normalizedQuantities.entries()) {
      const item = store.menu.find((m) => m.id === menuId);
      if (!item || !item.available) {
        res.status(409).json({ error: `${item?.name || 'Selected item'} is currently unavailable.` });
        return;
      }
      if (item.stock < qty) {
        res.status(409).json({
          error: `Only ${item.stock} portion(s) of ${item.name} left in stock.`,
        });
        return;
      }
      lineItems.push({
        menuId: item.id,
        name: item.name,
        qty,
        price: item.price,
      });
      subtotal += item.price * qty;
      maxPrepMins = Math.max(maxPrepMins, item.prepMins);
      if (item.category === 'Fast Food' || item.category === 'Meals' || item.category === 'Breakfast') {
        hasHotFood = true;
      }
    }

    // Choose slot safely
    let slotToUse =
      (student.reservedSlotId && store.slots.find((s) => s.id === student.reservedSlotId)) ||
      (requestedSlotId && store.slots.find((s) => s.id === requestedSlotId)) ||
      null;

    if (!slotToUse || !slotToUse.isOpen || (student.reservedSlotId !== slotToUse.id && slotToUse.booked >= slotToUse.max)) {
      const firstAvail = store.slots.find((s) => s.day === 'today' && s.isOpen && s.booked < s.max) || null;
      if (!firstAvail) {
        res.status(409).json({ error: 'All pickup slots are currently full.' });
        return;
      }
      slotToUse = firstAvail;
    }

    if (student.reservedSlotId !== slotToUse.id) {
      slotToUse.booked += 1;
      student.reservedSlotId = slotToUse.id;
    }

    // Deduct stock atomically
    for (const line of lineItems) {
      const menuItem = store.menu.find((m) => m.id === line.menuId);
      if (menuItem) {
        menuItem.stock = Math.max(0, menuItem.stock - line.qty);
        if (menuItem.stock === 0) {
          menuItem.available = false;
        }
      }
    }

    const taxAmount = taxEnabled ? Math.round(subtotal * 0.05) : 0;
    const grandTotal = subtotal + taxAmount;

    const existingNums = [
      ...store.orders.map((o) => parseInt(o.id.replace(/\D/g, ''), 10) || 100),
      ...store.history.map((h) => parseInt(h.id.replace(/\D/g, ''), 10) || 100),
    ];
    const nextNum = Math.max(107, ...existingNums) + 1;
    const token = `TIU-${nextNum}`;
    const counter = hasHotFood ? 'Counter 2' : 'Counter 1';
    const itemsSummary = lineItems.map((i) => `${i.name} ×${i.qty}`).join(', ');

    const newOrder: CanteenOrder = {
      id: token,
      student: `${student.name} (${student.collegeId})`,
      studentCollegeId: student.canonicalId,
      itemsSummary,
      items: lineItems,
      total: grandTotal,
      slotId: slotToUse.id,
      slotTime: slotToUse.time,
      counter,
      status: 'Placed',
      prepMins: maxPrepMins,
      paymentMethod,
      createdAt: formatTimeNow(),
    };

    store.orders.push(newOrder);
    addNotification({
      title: `Order #${token} Confirmed`,
      message: `${itemsSummary} queued for ${slotToUse.time} at ${counter}.`,
      tone: 'info',
      recipientCollegeId: student.canonicalId,
    });
    saveStore(store);

    res.status(201).json({
      order: newOrder,
      state: buildClientState(session),
    });
  });

  // --- Admin Operations ---
  app.post('/api/admin/orders/:orderId/advance', requireRole('admin'), (req: AuthedRequest, res) => {
    const orderId = sanitizeText(req.params.orderId, 40);
    const idx = store.orders.findIndex((o) => o.id === orderId);
    if (idx < 0) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const target = store.orders[idx];
    let message = '';

    if (target.status === 'Placed') {
      target.status = 'Preparing';
      message = `Order #${target.id} is now preparing.`;
    } else if (target.status === 'Preparing') {
      target.status = 'Ready';
      target.prepMins = 0;
      addNotification({
        title: `Order #${target.id} Ready for Pickup!`,
        message: `Collect ${target.itemsSummary} at ${target.counter}.`,
        tone: 'success',
        recipientCollegeId: target.studentCollegeId || 'ALL',
      });
      message = `Order #${target.id} marked Ready for collection!`;
    } else if (target.status === 'Ready') {
      store.dailySales += target.total;
      store.ordersServed += 1;
      const todayLabel = new Date().toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric',
      });
      store.history.unshift({
        id: target.id,
        date: todayLabel,
        itemsSummary: target.itemsSummary,
        total: target.total,
        slotTime: target.slotTime,
        studentCollegeId: target.studentCollegeId,
      });
      // Release the student's reserved slot if it matches this completed order
      if (target.studentCollegeId) {
        const owner = store.students.find((s) => s.canonicalId === target.studentCollegeId);
        if (owner && owner.reservedSlotId === target.slotId) {
          owner.reservedSlotId = null;
        }
      }
      store.orders.splice(idx, 1);
      message = `Order #${target.id} completed · ₹${target.total} added to Daily Sales.`;
    }

    saveStore(store);
    res.json({ message, state: buildClientState(req.session!) });
  });

  app.patch('/api/admin/kitchen', requireRole('admin'), (req: AuthedRequest, res) => {
    store.kitchenOpen = Boolean(req.body?.kitchenOpen);
    saveStore(store);
    res.json({ state: buildClientState(req.session!) });
  });

  app.post('/api/admin/menu', requireRole('admin'), (req: AuthedRequest, res) => {
    const name = sanitizeText(req.body?.name, 80);
    const price = Math.round(Number(req.body?.price));
    const category = sanitizeText(req.body?.category, 30) as FoodCategory;
    const diet = sanitizeText(req.body?.diet, 20) as DietType;
    const prepMins = Math.min(60, Math.max(1, Math.round(Number(req.body?.prepMins) || 5)));

    if (!name) {
      res.status(400).json({ error: 'Dish name is required.' });
      return;
    }
    if (!Number.isFinite(price) || price < 5 || price > 2000) {
      res.status(400).json({ error: 'Price must be between ₹5 and ₹2000.' });
      return;
    }
    if (!VALID_CATEGORIES.has(category)) {
      res.status(400).json({ error: 'Invalid food category.' });
      return;
    }
    if (!VALID_DIETS.has(diet)) {
      res.status(400).json({ error: 'Invalid diet type.' });
      return;
    }

    const defaultImgMap: Record<FoodCategory, string> = {
      Breakfast: '/src/assets/images/canteen_paneer_roll_1797452913365.jpg',
      Snacks: '/src/assets/images/canteen_samosa_chai_1797452912758.jpg',
      'Fast Food': '/src/assets/images/canteen_veg_burger_1797452913047.jpg',
      Meals: '/src/assets/images/canteen_veg_thali_1797452914576.jpg',
      Beverages: '/src/assets/images/canteen_cold_coffee_1797452914515.jpg',
    };

    const nextId = Math.max(0, ...store.menu.map((m) => m.id)) + 1;
    const created: MenuItem = {
      id: nextId,
      name,
      category,
      price,
      diet,
      available: true,
      stock: 12,
      prepMins,
      bestSeller: false,
      counter:
        category === 'Beverages' || category === 'Snacks'
          ? 'Counter 1 · Beverages & Snacks'
          : 'Counter 2 · Hot Food',
      img: defaultImgMap[category],
    };

    store.menu.unshift(created);
    saveStore(store);
    res.status(201).json({ item: created, state: buildClientState(req.session!) });
  });

  app.patch('/api/admin/menu/:id', requireRole('admin'), (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const item = store.menu.find((m) => m.id === id);
    if (!item) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }

    if (typeof req.body?.priceDelta === 'number') {
      item.price = Math.min(2000, Math.max(5, item.price + Math.round(req.body.priceDelta)));
    }
    if (typeof req.body?.stockDelta === 'number') {
      const nextStock = Math.max(0, Math.min(500, item.stock + Math.round(req.body.stockDelta)));
      item.stock = nextStock;
      item.available = nextStock > 0;
    }
    if (typeof req.body?.toggleAvailable === 'boolean' && req.body.toggleAvailable) {
      item.available = !item.available;
      if (item.available && item.stock === 0) {
        item.stock = 10;
      }
    }

    saveStore(store);
    res.json({ item, state: buildClientState(req.session!) });
  });

  app.delete('/api/admin/menu/:id', requireRole('admin'), (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    store.menu = store.menu.filter((m) => m.id !== id);
    saveStore(store);
    res.json({ state: buildClientState(req.session!) });
  });

  app.post('/api/admin/menu/clear-unavailable', requireRole('admin'), (req: AuthedRequest, res) => {
    store.menu = store.menu.filter((m) => m.available);
    saveStore(store);
    res.json({ state: buildClientState(req.session!) });
  });

  app.post('/api/admin/slots', requireRole('admin'), (req: AuthedRequest, res) => {
    const time = sanitizeText(req.body?.time, 40);
    const label = sanitizeText(req.body?.label, 60) || 'Break Pickup Window';
    const max = Math.max(5, Math.min(200, Math.round(Number(req.body?.max) || 15)));
    if (!time) {
      res.status(400).json({ error: 'Slot timing is required.' });
      return;
    }
    const newSlot: PickupSlot = {
      id: `slot-${Date.now()}`,
      day: 'today',
      time,
      label,
      max,
      booked: 0,
      isOpen: true,
    };
    store.slots.push(newSlot);
    saveStore(store);
    res.status(201).json({ slot: newSlot, state: buildClientState(req.session!) });
  });

  app.patch('/api/admin/slots/:id', requireRole('admin'), (req: AuthedRequest, res) => {
    const id = sanitizeText(req.params.id, 60);
    const slot = store.slots.find((s) => s.id === id);
    if (!slot) {
      res.status(404).json({ error: 'Pickup slot not found.' });
      return;
    }
    if (typeof req.body?.maxDelta === 'number') {
      slot.max = Math.max(slot.booked, Math.max(5, Math.min(200, slot.max + Math.round(req.body.maxDelta))));
    }
    if (typeof req.body?.toggleOpen === 'boolean' && req.body.toggleOpen) {
      slot.isOpen = !slot.isOpen;
    }
    saveStore(store);
    res.json({ slot, state: buildClientState(req.session!) });
  });

  // --- Admin Student Roster & Default Password Management ---
  app.get('/api/admin/students', requireRole('admin'), (_req, res) => {
    res.json({
      students: store.students.map(toRosterRecord),
      defaultPasswordConfigured: isDefaultPasswordConfigured(),
    });
  });

  app.post('/api/admin/students', requireRole('admin'), (req: AuthedRequest, res) => {
    const rawId = typeof req.body?.collegeId === 'string' ? req.body.collegeId : '';
    const name = sanitizeText(req.body?.name, 80);
    const department = sanitizeText(req.body?.department, 30).toUpperCase() || 'CSE';
    const batch = sanitizeText(req.body?.batch, 12) || '2026';

    if (!isValidCollegeIdFormat(rawId)) {
      res.status(400).json({
        error: 'College ID must start with TIU and contain 7–20 alphanumeric characters (e.g. TIU/2026/CSE/042).',
      });
      return;
    }
    if (!name) {
      res.status(400).json({ error: 'Student full name is required.' });
      return;
    }

    const canonical = canonicalizeCollegeId(rawId);
    if (store.students.some((s) => s.canonicalId === canonical)) {
      res.status(409).json({ error: 'This TIU College ID is already registered.' });
      return;
    }

    const created: StoredStudent = {
      collegeId: formatDisplayCollegeId(rawId),
      canonicalId: canonical,
      name,
      department,
      batch,
      passwordHash: null,
      mustChangePassword: true,
      passwordUpdatedAt: null,
      reservedSlotId: null,
      createdAt: new Date().toISOString(),
    };

    store.students.unshift(created);
    saveStore(store);
    res.status(201).json({
      student: toRosterRecord(created),
      state: buildClientState(req.session!),
    });
  });

  app.post(
    '/api/admin/students/:canonicalId/reset-password',
    requireRole('admin'),
    (req: AuthedRequest, res) => {
      const canonical = canonicalizeCollegeId(req.params.canonicalId || '');
      const student = store.students.find((s) => s.canonicalId === canonical);
      if (!student) {
        res.status(404).json({ error: 'Student ID not found.' });
        return;
      }
      student.passwordHash = null;
      student.mustChangePassword = true;
      student.passwordUpdatedAt = null;
      revokeSubjectSessions('student', canonical);
      saveStore(store);
      res.json({
        student: toRosterRecord(student),
        state: buildClientState(req.session!),
      });
    }
  );

  app.delete('/api/admin/students/:canonicalId', requireRole('admin'), (req: AuthedRequest, res) => {
    const canonical = canonicalizeCollegeId(req.params.canonicalId || '');
    const student = store.students.find((s) => s.canonicalId === canonical);
    if (!student) {
      res.status(404).json({ error: 'Student ID not found.' });
      return;
    }
    if (student.reservedSlotId) {
      const slot = store.slots.find((s) => s.id === student.reservedSlotId);
      if (slot) slot.booked = Math.max(0, slot.booked - 1);
    }
    store.students = store.students.filter((s) => s.canonicalId !== canonical);
    revokeSubjectSessions('student', canonical);
    saveStore(store);
    res.json({ state: buildClientState(req.session!) });
  });

  app.patch('/api/admin/settings/default-password', requireRole('admin'), async (req, res) => {
    if (ENV_DEFAULT_STUDENT_PW) {
      res.status(409).json({
        error: 'Default student password is managed by the TIU_DEFAULT_STUDENT_PASSWORD environment variable.',
      });
      return;
    }
    const nextPassword =
      typeof req.body?.defaultStudentPassword === 'string'
        ? req.body.defaultStudentPassword
        : '';
    if (nextPassword.length < 6 || nextPassword.length > 72) {
      res.status(400).json({
        error: 'Default student password must be between 6 and 72 characters.',
      });
      return;
    }
    store.defaultStudentPasswordHash = await hashPassword(nextPassword);
    saveStore(store);
    res.json({ ok: true, defaultPasswordConfigured: true });
  });

  // Catch-all for unknown API routes
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}

async function start() {
  const app = createApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const srcAssets = path.resolve(process.cwd(), 'src/assets');
    if (fs.existsSync(srcAssets)) {
      app.use('/src/assets', express.static(srcAssets));
    }
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TIU Smart Canteen server running at http://0.0.0.0:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
