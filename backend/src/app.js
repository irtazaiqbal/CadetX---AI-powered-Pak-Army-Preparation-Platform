const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const pinoHttp = require('pino-http');

const { notFound, errorHandler } = require('./shared/middleware/errorHandler');

const app = express();

// CLIENT_ORIGIN may hold several comma-separated origins.
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(pinoHttp({ redact: ['req.headers.authorization', 'req.headers.cookie'] }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'CadetX API' }));

// Feature modules
app.use('/api/auth', require('./modules/auth'));   // login system
app.use('/api/admin', require('./modules/admin')); // users + audit logs (admin only)
app.use('/api', require('./modules/mcq'));         // categories, PDF upload, MCQ review, question bank
app.use('/api/initials', require('./modules/initials')); // initial test preparation modules
app.use('/api/eligibility', require('./modules/eligibility')); // candidate eligibility assessment

// These two MUST stay last, after every route.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
