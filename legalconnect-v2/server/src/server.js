require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { connectDB } = require('./config/db');
const { apiLimiter } = require('./middleware/rateLimiter');
const { startSlaScheduler } = require('./services/slaScheduler');
const { verifyAuditChain } = require('./services/auditService');
const { checkSupabaseConnection, syncCoreToSupabase, restoreFromSupabase } = require('./services/supabaseSyncService');
const { seedDatabase } = require('./seed');

const authRoutes = require('./routes/authRoutes');
const clientRoutes = require('./routes/clientRoutes');
const lawyerRoutes = require('./routes/lawyerRoutes');
const policeRoutes = require('./routes/policeRoutes');
const documentRoutes = require('./routes/documentRoutes');

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use('/api', apiLimiter);

// Zero public /uploads static route — all evidence is served via 5-minute HMAC signed tokens.

app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'Vakilsab API', health: '/api/health' });
});

app.get('/api/health', async (req, res) => {
  const fullCheck = req.query.full === 'true';
  const auditIntegrity = await verifyAuditChain();
  const supabaseStatus = fullCheck
    ? await checkSupabaseConnection()
    : { configured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) };
  res.json({
    status: 'ok',
    service: 'Vakilsab API',
    auditChain: auditIntegrity,
    supabase: supabaseStatus,
  });
});

app.post('/api/supabase/sync', async (req, res) => {
  try {
    const result = await syncCoreToSupabase();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/client', clientRoutes);
app.use('/api/lawyer', lawyerRoutes);
app.use('/api/police', policeRoutes);
app.use('/api/documents', documentRoutes);

app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

const PORT = Number(process.env.PORT || 5000);

async function start() {
  await connectDB();
  const restoreRes = await restoreFromSupabase().catch((err) => ({ restored: false, error: err.message }));
  if (restoreRes.restored) {
    console.log('[Server] Restored data from Supabase:', restoreRes);
  }
  if (process.env.AUTO_SEED === 'true') {
    const seedRes = await seedDatabase();
    if (seedRes.seeded) {
      console.log('[Server]', seedRes.message);
    }
  }
  startSlaScheduler();
  app.listen(PORT, () => {
    console.log(`[Server] Vakilsab running on http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error('[Server] Startup failed:', err);
    process.exit(1);
  });
}

module.exports = { app, start };
