const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');
const config = require('./config');
const { initDb } = require('./utils/db');
const { seedDemo } = require('./services/demoSeed');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const publicRoutes = require('./routes/public');

async function main() {
  await initDb();
  if (config.demoMode) {
    await seedDemo();
  }

  const app = express();

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(compression());
  app.use(morgan(config.env === 'production' ? 'combined' : 'dev'));
  app.use(cors({
    origin: config.frontendUrl,
    credentials: true,
  }));
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api/', limiter);

  // Static uploads
  app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

  // Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', publicRoutes);

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      demoMode: config.demoMode,
      time: new Date().toISOString(),
      service: 'toronto-roleplay-api',
    });
  });

  // 404
  app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Error handler
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({
      error: config.env === 'production' ? 'Internal server error' : err.message,
    });
  });

  app.listen(config.port, () => {
    console.log(`\n🚀 TORONTO ROLEPLAY API running on http://localhost:${config.port}`);
    console.log(`   DEMO_MODE = ${config.demoMode}`);
    console.log(`   Frontend  = ${config.frontendUrl}`);
    if (config.demoMode && config.env !== 'production') {
      console.log(`\n   Demo Owner: ${config.ownerBootstrap.email}`);
      console.log(`   Demo Pass : ${config.ownerBootstrap.password}`);
      console.log(`   Demo Admin: admin@torontoroleplay.com / AdminDemo123!\n`);
    }
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
