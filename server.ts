import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type {NextFunction, Request, Response} from 'express';
import {createServer as createViteServer} from 'vite';

dotenv.config();

interface StoreAppRecord {
  id: string;
  name: string;
  url: string;
  logoUrl: string;
  checkmarkId: number;
  accentColor: string;
  createdAt: string;
}

interface AdminCredentialRecord {
  salt: string;
  hash: string;
}

interface StoreDatabase {
  adminAuth: AdminCredentialRecord | null;
  apps: StoreAppRecord[];
}

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const DEFAULT_APPS: StoreAppRecord[] = [
  {
    id: 'app-next-topper',
    name: 'NEXT TOPPER',
    url: '',
    logoUrl: '',
    checkmarkId: 1,
    accentColor: '#0f3d32',
    createdAt: '2026-11-30T00:00:00.000Z',
  },
  {
    id: 'app-khan-gs',
    name: 'KHAN G S',
    url: '',
    logoUrl: '',
    checkmarkId: 2,
    accentColor: '#0e364f',
    createdAt: '2026-11-30T00:00:01.000Z',
  },
  {
    id: 'app-vidyakul',
    name: 'VIDYAKUL',
    url: '',
    logoUrl: '',
    checkmarkId: 3,
    accentColor: '#251c5a',
    createdAt: '2026-11-30T00:00:02.000Z',
  },
  {
    id: 'app-career-w',
    name: 'CAREER W',
    url: '',
    logoUrl: '',
    checkmarkId: 4,
    accentColor: '#4c1423',
    createdAt: '2026-11-30T00:00:03.000Z',
  },
];

function ensureStorage(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, {recursive: true});
  }
  if (!fs.existsSync(STORE_FILE)) {
    const initial: StoreDatabase = {
      adminAuth: null,
      apps: DEFAULT_APPS,
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
  }
}

function readDatabase(): StoreDatabase {
  ensureStorage();
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
    return {
      adminAuth:
        parsed.adminAuth &&
        typeof parsed.adminAuth.salt === 'string' &&
        typeof parsed.adminAuth.hash === 'string'
          ? parsed.adminAuth
          : null,
      apps: Array.isArray(parsed.apps) ? parsed.apps : DEFAULT_APPS,
    };
  } catch {
    return {
      adminAuth: null,
      apps: DEFAULT_APPS,
    };
  }
}

function writeDatabase(db: StoreDatabase): void {
  ensureStorage();
  const tempPath = `${STORE_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_FILE);
}

function getEnvAdminCode(): string {
  return (process.env.ADMIN_ACCESS_CODE ?? '').trim();
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function verifySecretEqual(input: string, target: string): boolean {
  const a = sha256Buffer(input);
  const b = sha256Buffer(target);
  return crypto.timingSafeEqual(a, b);
}

function hashAccessCode(code: string, saltHex?: string): AdminCredentialRecord {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(code, salt, 64).toString('hex');
  return {salt, hash: derived};
}

function verifyScryptCode(code: string, record: AdminCredentialRecord): boolean {
  const derived = crypto.scryptSync(code, record.salt, 64);
  const expected = Buffer.from(record.hash, 'hex');
  if (derived.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expected);
}

function signAdminToken(): {token: string; expiresAt: number} {
  const expiresAt = Date.now() + 12 * 60 * 60 * 1000;
  const payload = Buffer.from(
    JSON.stringify({role: 'admin', exp: expiresAt}),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return {token: `${payload}.${sig}`, expiresAt};
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }
  const [payload, sig] = parts;
  if (!payload || !sig) {
    return false;
  }
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) {
    return false;
  }
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as {role?: string; exp?: number};
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({error: 'Admin authorization required.'});
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({error: 'Invalid or expired admin session.'});
    return;
  }
  next();
}

function isValidAppUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidLogoUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) {
    return true;
  }
  if (/^\/uploads\/[a-f0-9-]+\.(png|jpg|webp)$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeAccentColor(raw: unknown): string {
  if (typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.trim())) {
    return raw.trim();
  }
  return '#172554';
}

function detectImageType(buffer: Buffer): {ext: 'png' | 'jpg' | 'webp'; mime: string} | null {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return {ext: 'png', mime: 'image/png'};
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return {ext: 'jpg', mime: 'image/jpeg'};
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return {ext: 'webp', mime: 'image/webp'};
  }
  return null;
}

async function startServer(): Promise<void> {
  ensureStorage();
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '4mb'}));

  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const rawName = String(req.params.filename || '');
    if (!/^[a-f0-9-]+\.(png|jpg|webp)$/i.test(rawName)) {
      res.status(404).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(resolved);
  });

  app.get('/api/apps', (_req: Request, res: Response) => {
    const db = readDatabase();
    res.json({apps: db.apps});
  });

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const db = readDatabase();
    const hasEnvCode = getEnvAdminCode().length > 0;
    const isClaimed = Boolean(db.adminAuth);
    res.json({
      hasEnvCode,
      isClaimed,
      needsSetup: !hasEnvCode && !isClaimed,
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const envCode = getEnvAdminCode();
    const db = readDatabase();
    if (envCode.length > 0 || db.adminAuth) {
      res.status(409).json({error: 'Admin access code is already configured.'});
      return;
    }
    const accessCode = typeof req.body?.accessCode === 'string' ? req.body.accessCode.trim() : '';
    if (accessCode.length < 6 || accessCode.length > 128) {
      res.status(400).json({error: 'Access code must be between 6 and 128 characters.'});
      return;
    }
    db.adminAuth = hashAccessCode(accessCode);
    writeDatabase(db);
    const session = signAdminToken();
    res.status(201).json(session);
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const accessCode = typeof req.body?.accessCode === 'string' ? req.body.accessCode.trim() : '';
    if (!accessCode) {
      res.status(400).json({error: 'Access code is required.'});
      return;
    }

    const envCode = getEnvAdminCode();
    const db = readDatabase();

    if (envCode.length > 0) {
      if (!verifySecretEqual(accessCode, envCode)) {
        res.status(401).json({error: 'Invalid admin access code.'});
        return;
      }
      res.json(signAdminToken());
      return;
    }

    if (!db.adminAuth) {
      res.status(409).json({error: 'Admin access code has not been set up yet.'});
      return;
    }

    if (!verifyScryptCode(accessCode, db.adminAuth)) {
      res.status(401).json({error: 'Invalid admin access code.'});
      return;
    }

    res.json(signAdminToken());
  });

  app.post('/api/upload', requireAdmin, (req: Request, res: Response) => {
    const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64.trim() : '';
    if (!dataBase64) {
      res.status(400).json({error: 'Image payload is required.'});
      return;
    }
    const base64Body = dataBase64.includes(',') ? dataBase64.split(',')[1] ?? '' : dataBase64;
    let buffer: Buffer;
    try {
      buffer = Buffer.from(base64Body, 'base64');
    } catch {
      res.status(400).json({error: 'Invalid base64 image encoding.'});
      return;
    }
    if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
      res.status(400).json({error: 'Image must be under 2 MB.'});
      return;
    }
    const detected = detectImageType(buffer);
    if (!detected) {
      res.status(400).json({error: 'Only PNG, JPG, and WebP images are supported.'});
      return;
    }

    ensureStorage();
    const filename = `${crypto.randomUUID()}.${detected.ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({error: 'Invalid upload path.'});
      return;
    }
    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({url: `/uploads/${filename}`});
  });

  app.post('/api/apps', requireAdmin, (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const logoUrl = typeof req.body?.logoUrl === 'string' ? req.body.logoUrl.trim() : '';
    const rawCheckmark = Number(req.body?.checkmarkId);
    const checkmarkId =
      Number.isInteger(rawCheckmark) && rawCheckmark >= 1 && rawCheckmark <= 45 ? rawCheckmark : 1;
    const accentColor = normalizeAccentColor(req.body?.accentColor);

    if (!name || name.length > 60) {
      res.status(400).json({error: 'App name is required (max 60 characters).'});
      return;
    }
    if (!isValidAppUrl(url)) {
      res.status(400).json({error: 'App link must start with http:// or https://.'});
      return;
    }
    if (!isValidLogoUrl(logoUrl)) {
      res.status(400).json({error: 'Logo URL must be a valid uploaded path or http(s) URL.'});
      return;
    }

    const db = readDatabase();
    const created: StoreAppRecord = {
      id: `app-${crypto.randomUUID()}`,
      name,
      url,
      logoUrl,
      checkmarkId,
      accentColor,
      createdAt: new Date().toISOString(),
    };
    db.apps.push(created);
    writeDatabase(db);
    res.status(201).json({app: created, apps: db.apps});
  });

  app.put('/api/apps/:id', requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const db = readDatabase();
    const index = db.apps.findIndex((item) => item.id === id);
    if (index === -1) {
      res.status(404).json({error: 'App not found.'});
      return;
    }

    const existing = db.apps[index];
    const name =
      typeof req.body?.name === 'string' ? req.body.name.trim() : existing.name;
    const url =
      typeof req.body?.url === 'string' ? req.body.url.trim() : existing.url;
    const logoUrl =
      typeof req.body?.logoUrl === 'string' ? req.body.logoUrl.trim() : existing.logoUrl;
    const rawCheckmark =
      req.body?.checkmarkId !== undefined ? Number(req.body.checkmarkId) : existing.checkmarkId;
    const checkmarkId =
      Number.isInteger(rawCheckmark) && rawCheckmark >= 1 && rawCheckmark <= 45
        ? rawCheckmark
        : existing.checkmarkId;
    const accentColor =
      req.body?.accentColor !== undefined
        ? normalizeAccentColor(req.body.accentColor)
        : existing.accentColor;

    if (!name || name.length > 60) {
      res.status(400).json({error: 'App name is required (max 60 characters).'});
      return;
    }
    if (!isValidAppUrl(url)) {
      res.status(400).json({error: 'App link must start with http:// or https://.'});
      return;
    }
    if (!isValidLogoUrl(logoUrl)) {
      res.status(400).json({error: 'Logo URL must be a valid uploaded path or http(s) URL.'});
      return;
    }

    db.apps[index] = {
      ...existing,
      name,
      url,
      logoUrl,
      checkmarkId,
      accentColor,
    };
    writeDatabase(db);
    res.json({app: db.apps[index], apps: db.apps});
  });

  app.post('/api/apps/reorder', requireAdmin, (req: Request, res: Response) => {
    const orderedIds = Array.isArray(req.body?.orderedIds)
      ? req.body.orderedIds.filter((v: unknown): v is string => typeof v === 'string')
      : [];
    const db = readDatabase();
    const map = new Map(db.apps.map((item) => [item.id, item]));
    const reordered: StoreAppRecord[] = [];
    for (const id of orderedIds) {
      const found = map.get(id);
      if (found) {
        reordered.push(found);
        map.delete(id);
      }
    }
    for (const leftover of map.values()) {
      reordered.push(leftover);
    }
    db.apps = reordered;
    writeDatabase(db);
    res.json({apps: db.apps});
  });

  app.delete('/api/apps/:id', requireAdmin, (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const db = readDatabase();
    const nextApps = db.apps.filter((item) => item.id !== id);
    if (nextApps.length === db.apps.length) {
      res.status(404).json({error: 'App not found.'});
      return;
    }
    db.apps = nextApps;
    writeDatabase(db);
    res.json({apps: db.apps});
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err: unknown) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
