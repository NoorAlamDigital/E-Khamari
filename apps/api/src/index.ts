import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {
  calculateDailyRation,
  type CattleBreed,
  type CattlePurpose,
  type RationInput,
} from '@ekhamari/shared';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 4000;

const ALLOWED_BREEDS: readonly CattleBreed[] = [
  'local',
  'crossbred',
  'friesian',
  'sahiwal',
  'brahma',
  'other',
];
const ALLOWED_PURPOSES: readonly CattlePurpose[] = ['dairy', 'beef', 'breeding'];

const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// Hide framework fingerprint
app.disable('x-powered-by');

// Basic security headers on all API responses
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// Strict CORS allowlist
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS policy'));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Limit JSON body size to mitigate payload DoS
app.use(express.json({ limit: '100kb' }));

// Lightweight in-memory rate limiter (100 requests per minute per IP)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 100;

app.use((req: Request, res: Response, next: NextFunction) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const bucket = rateBuckets.get(ip);

  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    next();
    return;
  }

  if (bucket.count >= RATE_MAX) {
    res.status(429).json({ error: 'Too many requests. Please try again later.' });
    return;
  }

  bucket.count += 1;
  next();
});

// Periodically clean expired rate-limit entries
setInterval(() => {
  const now = Date.now();
  for (const [ip, bucket] of rateBuckets.entries()) {
    if (now > bucket.resetAt) rateBuckets.delete(ip);
  }
}, RATE_WINDOW_MS).unref();

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'e-khamari-api',
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/ration/calculate', (req: Request, res: Response) => {
  const body = req.body as Partial<RationInput> | undefined;

  if (
    !body ||
    typeof body.weightKg !== 'number' ||
    !Number.isFinite(body.weightKg) ||
    body.weightKg < 10 ||
    body.weightKg > 2000
  ) {
    res.status(400).json({ error: 'weightKg must be a finite number between 10 and 2000.' });
    return;
  }

  if (!body.breed || !ALLOWED_BREEDS.includes(body.breed)) {
    res.status(400).json({ error: 'Invalid breed value.' });
    return;
  }

  if (!body.purpose || !ALLOWED_PURPOSES.includes(body.purpose)) {
    res.status(400).json({ error: 'Invalid purpose value.' });
    return;
  }

  const ageMonths =
    typeof body.ageMonths === 'number' && Number.isFinite(body.ageMonths)
      ? Math.max(0, Math.min(480, body.ageMonths))
      : 24;

  const dailyMilkLiters =
    typeof body.dailyMilkLiters === 'number' && Number.isFinite(body.dailyMilkLiters)
      ? Math.max(0, Math.min(150, body.dailyMilkLiters))
      : 0;

  const result = calculateDailyRation({
    weightKg: body.weightKg,
    ageMonths,
    breed: body.breed,
    purpose: body.purpose,
    dailyMilkLiters,
    isPregnant: Boolean(body.isPregnant),
  });

  res.json(result);
});

// Safe global error handler (never expose internal stack traces)
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err.message === 'Origin not allowed by CORS policy') {
    res.status(403).json({ error: 'Access denied by CORS policy.' });
    return;
  }
  console.error('API Error:', err.message);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`e-KHAMARI API running securely on http://localhost:${PORT}`);
});
