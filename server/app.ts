import express, { type Request, type Response, type NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { z } from 'zod';
import { db } from './db';
import { createSessionToken, hashPassword, hashSessionToken, verifyPassword } from './security';

type Role = 'seeker' | 'provider' | 'admin';
type User = { id: number; name: string; email: string; role: Role };
type Row = Record<string, unknown>;
type RequestWithUser = Request & { user?: User };
class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
function fail(status: number, message: string): never {
  throw new HttpError(status, message);
}
const userFromRow = (row: Row): User => ({
  id: Number(row.id),
  name: String(row.name),
  email: String(row.email),
  role: row.role as Role,
});
const rowsForProperties = `SELECT p.*, u.name AS owner_name, u.email AS owner_email, u.role AS owner_role
  FROM properties p LEFT JOIN users u ON u.id = p.owner_id`;
function propertyFromRow(row: Row) {
  const owner =
    row.owner_id == null
      ? null
      : {
          id: Number(row.owner_id),
          name: String(row.owner_name || 'Property provider'),
          email: String(row.owner_email || ''),
          role: (row.owner_role || 'provider') as Role,
        };
  return {
    id: Number(row.id),
    title: String(row.title),
    location: String(row.location),
    address: String(row.address),
    type: String(row.type),
    transactionType: row.transaction_type,
    price: Number(row.price),
    bedrooms: Number(row.bedrooms),
    bathrooms: Number(row.bathrooms),
    area: Number(row.area),
    description: String(row.description),
    amenities: JSON.parse(String(row.amenities)) as string[],
    images: JSON.parse(String(row.images)) as string[],
    status: row.status,
    active: Boolean(row.active),
    featured: Boolean(row.featured),
    owner,
    ownerId: row.owner_id == null ? null : Number(row.owner_id),
    ownerName: owner?.name || '',
  };
}
function propertyById(id: number) {
  return db.prepare(`${rowsForProperties} WHERE p.id = ?`).get(id) as Row | undefined;
}
function userById(id: number) {
  return db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(id) as
    Row | undefined;
}
function requireUser(req: RequestWithUser): User {
  if (!req.user) fail(401, 'Sign in to continue.');
  return req.user;
}
function requireRole(user: User, ...roles: Role[]) {
  if (!roles.includes(user.role)) fail(403, 'You do not have permission to do that.');
}
function canManage(user: User, row: Row) {
  if (user.role !== 'admin' && (user.role !== 'provider' || Number(row.owner_id) !== user.id))
    fail(403, 'You can only manage your own listings.');
}
function getPropertyForUser(id: number, user?: User) {
  const row = propertyById(id);
  if (!row || (!row.active && row.owner_id !== user?.id && user?.role !== 'admin'))
    fail(404, 'Property not found.');
  return propertyFromRow(row);
}
function parseCookie(header = '', key: string) {
  const part = header
    .split(';')
    .map((value) => value.trim())
    .find((value) => value.startsWith(`${key}=`));
  return part ? decodeURIComponent(part.slice(key.length + 1)) : '';
}
function sessionMiddleware(req: RequestWithUser, _res: Response, next: NextFunction) {
  const token = parseCookie(req.headers.cookie, 'estatehub_session');
  if (token) {
    const session = db
      .prepare(`SELECT s.user_id FROM sessions s WHERE s.token_hash = ? AND s.expires_at > ?`)
      .get(hashSessionToken(token), Date.now()) as { user_id: number } | undefined;
    if (session) {
      const row = userById(session.user_id);
      if (row) req.user = userFromRow(row);
    }
  }
  next();
}
function startSession(res: Response, userId: number) {
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
  const token = createSessionToken();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    hashSessionToken(token),
    userId,
    Date.now() + 7 * 24 * 60 * 60 * 1000,
  );
  res.cookie('estatehub_session', token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}
function sameOriginJson(req: RequestWithUser, _res: Response, next: NextFunction) {
  if (!['POST', 'PATCH', 'DELETE', 'PUT'].includes(req.method)) return next();
  if (!req.is('application/json')) return next(new HttpError(415, 'Send changes as JSON.'));
  const origin = req.get('origin');
  if (origin) {
    try {
      if (new URL(origin).host !== req.get('host'))
        return next(new HttpError(403, 'Cross-origin changes are not allowed.'));
    } catch {
      return next(new HttpError(403, 'Cross-origin changes are not allowed.'));
    }
  }
  next();
}

const propertySchema = z
  .object({
    title: z.string().trim().min(4).max(120),
    location: z.string().trim().min(2).max(100),
    address: z.string().trim().min(5).max(240),
    type: z.enum(['Apartment', 'Villa', 'Plot', 'Commercial']),
    transactionType: z.enum(['buy', 'rent']),
    price: z.number().int().positive().max(2_000_000_000),
    bedrooms: z.number().int().min(0).max(20),
    bathrooms: z.number().int().min(0).max(20),
    area: z.number().int().positive().max(2_000_000),
    description: z.string().trim().min(30).max(5000),
    amenities: z.array(z.string().trim().min(1).max(80)).max(30),
    images: z
      .array(z.string().regex(/^\/images\/[a-zA-Z0-9_-]+\.jpg$/))
      .min(1)
      .max(10),
    status: z.enum(['available', 'sold', 'rented']),
  })
  .strict();
const idParam = z.coerce.number().int().positive();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
});
const router = express.Router();
router.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
router.use(express.json({ limit: '64kb', type: 'application/json' }));
router.use(sessionMiddleware);
router.use(sameOriginJson);

router.get('/health', (_req, res) => res.json({ status: 'ok' }));
router.get('/meta', (_req, res) => {
  const locations = db
    .prepare('SELECT DISTINCT location FROM properties WHERE active = 1 ORDER BY location')
    .all() as { location: string }[];
  const total = db.prepare('SELECT COUNT(*) AS total FROM properties WHERE active = 1').get() as {
    total: number;
  };
  res.json({ total: total.total, locations: locations.map((row) => row.location) });
});

router.post('/auth/register', authLimiter, (req, res) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().email().max(254),
      password: z.string().min(8).max(128),
      role: z.enum(['seeker', 'provider']).default('seeker'),
    })
    .strict()
    .safeParse(req.body);
  if (!parsed.success)
    fail(400, parsed.error.issues[0]?.message || 'Check the registration details.');
  try {
    const info = db
      .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(
        parsed.data.name,
        parsed.data.email.toLowerCase(),
        hashPassword(parsed.data.password),
        parsed.data.role,
      );
    const user = userFromRow(userById(Number(info.lastInsertRowid))!);
    startSession(res, user.id);
    res.status(201).json({ user });
  } catch (error) {
    if (String(error).includes('UNIQUE')) fail(409, 'An account with this email already exists.');
    throw error;
  }
});
router.post('/auth/login', authLimiter, (req, res) => {
  const parsed = z
    .object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(128) })
    .strict()
    .safeParse(req.body);
  if (!parsed.success) fail(400, 'Enter a valid email and password.');
  const row = db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(parsed.data.email.toLowerCase()) as Row | undefined;
  if (!row || !verifyPassword(parsed.data.password, String(row.password_hash)))
    fail(401, 'Email or password is incorrect.');
  const user = userFromRow(row);
  startSession(res, user.id);
  res.json({ user });
});
router.get('/auth/me', (req: RequestWithUser, res) => res.json({ user: req.user || null }));
router.post('/auth/logout', (req: RequestWithUser, res) => {
  const token = parseCookie(req.headers.cookie, 'estatehub_session');
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashSessionToken(token));
  res.clearCookie('estatehub_session', {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
  res.json({});
});

router.get('/properties', (req: RequestWithUser, res) => {
  const querySchema = z
    .object({
      q: z.string().max(100).optional(),
      location: z.string().max(100).optional(),
      transaction: z.enum(['buy', 'rent']).optional(),
      type: z.enum(['Apartment', 'Villa', 'Plot', 'Commercial']).optional(),
      minPrice: z.coerce.number().int().nonnegative().optional(),
      maxPrice: z.coerce.number().int().positive().optional(),
      bedrooms: z.coerce.number().int().min(0).max(20).optional(),
      sort: z
        .enum(['recommended', 'price-asc', 'price-desc', 'newest', 'area-desc'])
        .default('recommended'),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(9),
    })
    .strict()
    .safeParse(req.query);
  if (!querySchema.success) fail(400, 'One or more search filters are invalid.');
  const q = querySchema.data;
  const clauses = ['p.active = 1'];
  const args: (string | number)[] = [];
  if (q.q) {
    clauses.push('(instr(lower(p.title), lower(?)) > 0 OR instr(lower(p.location), lower(?)) > 0)');
    args.push(q.q, q.q);
  }
  if (q.location) {
    clauses.push('p.location = ?');
    args.push(q.location);
  }
  if (q.transaction) {
    clauses.push('p.transaction_type = ?');
    args.push(q.transaction);
  }
  if (q.type) {
    clauses.push('p.type = ?');
    args.push(q.type);
  }
  if (q.minPrice !== undefined) {
    clauses.push('p.price >= ?');
    args.push(q.minPrice);
  }
  if (q.maxPrice !== undefined) {
    clauses.push('p.price <= ?');
    args.push(q.maxPrice);
  }
  if (q.bedrooms !== undefined) {
    clauses.push('p.bedrooms >= ?');
    args.push(q.bedrooms);
  }
  const where = clauses.join(' AND ');
  const order = {
    recommended: 'p.featured DESC, p.created_at DESC',
    'price-asc': 'p.price ASC',
    'price-desc': 'p.price DESC',
    newest: 'p.created_at DESC',
    'area-desc': 'p.area DESC',
  }[q.sort];
  const count = db
    .prepare(`SELECT COUNT(*) AS total FROM properties p WHERE ${where}`)
    .get(...args) as { total: number };
  const values = db
    .prepare(`${rowsForProperties} WHERE ${where} ORDER BY ${order} LIMIT ? OFFSET ?`)
    .all(...args, q.limit, (q.page - 1) * q.limit) as Row[];
  res.json({
    properties: values.map(propertyFromRow),
    total: count.total,
    page: q.page,
    pages: Math.ceil(count.total / q.limit),
  });
});
router.get('/properties/:id', (req: RequestWithUser, res) => {
  const id = idParam.safeParse(req.params.id);
  if (!id.success) fail(404, 'Property not found.');
  res.json({ property: getPropertyForUser(id.data, req.user) });
});

router.get('/favourites', (req: RequestWithUser, res) => {
  const user = requireUser(req);
  requireRole(user, 'seeker');
  const values = db
    .prepare(
      `${rowsForProperties} JOIN favourites f ON f.property_id = p.id WHERE f.user_id = ? AND p.active = 1 ORDER BY f.created_at DESC`,
    )
    .all(user.id) as Row[];
  res.json({ properties: values.map(propertyFromRow) });
});
router.post('/favourites/:id', (req: RequestWithUser, res) => {
  const user = requireUser(req);
  requireRole(user, 'seeker');
  const id = idParam.safeParse(req.params.id);
  if (!id.success) fail(404, 'Property not found.');
  const property = db.prepare('SELECT id FROM properties WHERE id = ? AND active = 1').get(id.data);
  if (!property) fail(404, 'Property not found.');
  db.prepare('INSERT OR IGNORE INTO favourites (user_id, property_id) VALUES (?, ?)').run(
    user.id,
    id.data,
  );
  res.json({});
});
router.delete('/favourites/:id', (req: RequestWithUser, res) => {
  const user = requireUser(req);
  requireRole(user, 'seeker');
  const id = idParam.safeParse(req.params.id);
  if (!id.success) fail(404, 'Property not found.');
  db.prepare('DELETE FROM favourites WHERE user_id = ? AND property_id = ?').run(user.id, id.data);
  res.json({});
});

router.get('/inquiries', (req: RequestWithUser, res) => {
  const user = requireUser(req);
  let where = '';
  const args: number[] = [];
  if (user.role === 'seeker') {
    where = 'WHERE i.user_id = ?';
    args.push(user.id);
  }
  if (user.role === 'provider') {
    where = 'WHERE p.owner_id = ?';
    args.push(user.id);
  }
  const values = db
    .prepare(
      `SELECT i.*, p.title, p.location, p.images, u.name AS sender, u.email
    FROM inquiries i JOIN properties p ON p.id = i.property_id JOIN users u ON u.id = i.user_id
    ${where} ORDER BY i.created_at DESC`,
    )
    .all(...args) as Row[];
  res.json({
    inquiries: values.map((row) => ({
      id: Number(row.id),
      property_id: Number(row.property_id),
      title: row.title,
      location: row.location,
      images: row.images,
      message: row.message,
      reply: row.reply,
      status: row.status,
      created_at: row.created_at,
      sender: row.sender,
      email: row.email,
    })),
  });
});
router.post('/inquiries', (req: RequestWithUser, res) => {
  const user = requireUser(req);
  requireRole(user, 'seeker');
  const parsed = z
    .object({
      propertyId: z.number().int().positive(),
      message: z.string().trim().min(10).max(2000),
    })
    .strict()
    .safeParse(req.body);
  if (!parsed.success) fail(400, parsed.error.issues[0]?.message || 'Check your inquiry.');
  const row = db
    .prepare('SELECT id, status FROM properties WHERE id = ? AND active = 1')
    .get(parsed.data.propertyId) as Row | undefined;
  if (!row) fail(404, 'Property not found.');
  if (row.status !== 'available') fail(409, 'This property is no longer available for inquiries.');
  db.prepare('INSERT INTO inquiries (user_id, property_id, message) VALUES (?, ?, ?)').run(
    user.id,
    parsed.data.propertyId,
    parsed.data.message,
  );
  res.status(201).json({});
});
router.patch('/inquiries/:id', (req: RequestWithUser, res) => {
  const user = requireUser(req);
  requireRole(user, 'provider', 'admin');
  const id = idParam.safeParse(req.params.id);
  if (!id.success) fail(404, 'Inquiry not found.');
  const parsed = z
    .object({ reply: z.string().trim().max(2000), status: z.enum(['replied', 'closed']) })
    .strict()
    .safeParse(req.body);
  if (!parsed.success || (parsed.data.status === 'replied' && !parsed.data.reply))
    fail(400, 'Add a reply or close the conversation.');
  const inquiry = db
    .prepare(
      'SELECT i.id, p.owner_id FROM inquiries i JOIN properties p ON p.id = i.property_id WHERE i.id = ?',
    )
    .get(id.data) as Row | undefined;
  if (!inquiry) fail(404, 'Inquiry not found.');
  if (user.role === 'provider' && Number(inquiry.owner_id) !== user.id)
    fail(403, 'You can only reply to inquiries for your listings.');
  db.prepare('UPDATE inquiries SET reply = ?, status = ? WHERE id = ?').run(
    parsed.data.reply || null,
    parsed.data.status,
    id.data,
  );
  res.json({});
});

router.get('/manage/properties', (req: RequestWithUser, res) => {
  const user = requireUser(req);
  requireRole(user, 'provider', 'admin');
  const where = user.role === 'admin' ? '' : 'WHERE p.owner_id = ?';
  const values = db
    .prepare(`${rowsForProperties} ${where} ORDER BY p.created_at DESC, p.id DESC`)
    .all(...(user.role === 'admin' ? [] : [user.id])) as Row[];
  res.json({ properties: values.map(propertyFromRow) });
});
router.get('/manage/providers', (req: RequestWithUser, res) => {
  requireRole(requireUser(req), 'admin');
  const providers = db
    .prepare("SELECT id, name, email FROM users WHERE role = 'provider' ORDER BY name")
    .all();
  res.json({ providers });
});
router.post('/properties', (req: RequestWithUser, res) => {
  const user = requireUser(req);
  requireRole(user, 'provider', 'admin');
  const parsed = propertySchema.safeParse(req.body);
  if (!parsed.success) fail(400, parsed.error.issues[0]?.message || 'Check the property details.');
  const p = parsed.data;
  const result = db
    .prepare(
      `INSERT INTO properties (owner_id, title, location, address, type, transaction_type, price, bedrooms, bathrooms, area, description, amenities, images, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      user.id,
      p.title,
      p.location,
      p.address,
      p.type,
      p.transactionType,
      p.price,
      p.bedrooms,
      p.bathrooms,
      p.area,
      p.description,
      JSON.stringify(p.amenities),
      JSON.stringify(p.images),
      p.status,
    );
  res
    .status(201)
    .json({ property: propertyFromRow(propertyById(Number(result.lastInsertRowid))!) });
});
router.patch('/properties/:id/moderation', (req: RequestWithUser, res) => {
  const user = requireUser(req);
  requireRole(user, 'admin');
  const id = idParam.safeParse(req.params.id);
  if (!id.success) fail(404, 'Property not found.');
  const parsed = z
    .object({ active: z.boolean().optional(), ownerId: z.number().int().positive().optional() })
    .strict()
    .safeParse(req.body);
  if (!parsed.success || (parsed.data.active === undefined && parsed.data.ownerId === undefined))
    fail(400, 'Choose a moderation change.');
  const row = propertyById(id.data);
  if (!row) fail(404, 'Property not found.');
  if (parsed.data.ownerId !== undefined) {
    const provider = db
      .prepare("SELECT id FROM users WHERE id = ? AND role = 'provider'")
      .get(parsed.data.ownerId);
    if (!provider) fail(400, 'Choose an eligible provider.');
    db.prepare('UPDATE properties SET owner_id = ? WHERE id = ?').run(parsed.data.ownerId, id.data);
  }
  if (parsed.data.active !== undefined)
    db.prepare('UPDATE properties SET active = ? WHERE id = ?').run(
      Number(parsed.data.active),
      id.data,
    );
  res.json({ property: propertyFromRow(propertyById(id.data)!) });
});
router.patch('/properties/:id', (req: RequestWithUser, res) => {
  const user = requireUser(req);
  requireRole(user, 'provider', 'admin');
  const id = idParam.safeParse(req.params.id);
  if (!id.success) fail(404, 'Property not found.');
  const row = propertyById(id.data);
  if (!row) fail(404, 'Property not found.');
  canManage(user, row);
  if (!row.active && user.role !== 'admin')
    fail(403, 'An administrator must restore this listing before it can be edited.');
  const parsed = propertySchema.safeParse(req.body);
  if (!parsed.success) fail(400, parsed.error.issues[0]?.message || 'Check the property details.');
  const p = parsed.data;
  db.prepare(
    `UPDATE properties SET title = ?, location = ?, address = ?, type = ?, transaction_type = ?, price = ?, bedrooms = ?, bathrooms = ?, area = ?, description = ?, amenities = ?, images = ?, status = ? WHERE id = ?`,
  ).run(
    p.title,
    p.location,
    p.address,
    p.type,
    p.transactionType,
    p.price,
    p.bedrooms,
    p.bathrooms,
    p.area,
    p.description,
    JSON.stringify(p.amenities),
    JSON.stringify(p.images),
    p.status,
    id.data,
  );
  res.json({ property: propertyFromRow(propertyById(id.data)!) });
});
router.delete('/properties/:id', (req: RequestWithUser, res) => {
  const user = requireUser(req);
  requireRole(user, 'provider', 'admin');
  const id = idParam.safeParse(req.params.id);
  if (!id.success) fail(404, 'Property not found.');
  const row = propertyById(id.data);
  if (!row) fail(404, 'Property not found.');
  canManage(user, row);
  const parsed = z.object({ confirmation: z.string() }).strict().safeParse(req.body);
  if (!parsed.success || parsed.data.confirmation !== row.title)
    fail(400, 'Enter the exact property title to confirm deletion.');
  db.prepare('DELETE FROM properties WHERE id = ?').run(id.data);
  res.json({});
});

export const apiRouter = router;
export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  const status =
    error instanceof HttpError ? error.status : error instanceof z.ZodError ? 400 : 500;
  const message =
    error instanceof HttpError
      ? error.message
      : error instanceof z.ZodError
        ? error.issues[0]?.message || 'Invalid request.'
        : 'Something went wrong.';
  if (status === 500) console.error(error);
  res.status(status).json({ error: message });
}
