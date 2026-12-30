import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { calculateDailyRation, type RationInput } from '@ekhamari/shared';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'e-khamari-api',
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/ration/calculate', (req, res) => {
  const body = req.body as Partial<RationInput>;
  if (!body || typeof body.weightKg !== 'number' || !body.breed || !body.purpose) {
    res.status(400).json({ error: 'Invalid ration input. Required: weightKg, breed, purpose.' });
    return;
  }

  const result = calculateDailyRation({
    weightKg: body.weightKg,
    ageMonths: body.ageMonths ?? 24,
    breed: body.breed,
    purpose: body.purpose,
    dailyMilkLiters: body.dailyMilkLiters ?? 0,
    isPregnant: Boolean(body.isPregnant),
  });

  res.json(result);
});

app.listen(PORT, () => {
  console.log(`e-KHAMARI API running on http://localhost:${PORT}`);
});
