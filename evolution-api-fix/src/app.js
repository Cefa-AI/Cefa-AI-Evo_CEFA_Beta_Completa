const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const config = require('./config');
const logger = require('./logger');

const instanceRoutes = require('./routes/instance');
const messageRoutes = require('./routes/message');
const webhookRoutes = require('./routes/webhook');
const chatRoutes = require('./routes/chat');

const app = express();

// ── Middlewares ──────────────────────────────────────────────────────────────
app.use(helmet());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({ windowMs: 60 * 1000, max: 300 });
app.use(limiter);

// Request logger
app.use((req, res, next) => {
    logger.info({ method: req.method, url: req.url }, 'request');
    next();
});

// ── Manager UI (public, no auth) ─────────────────────────────────────────────
app.use('/manager', express.static(path.join(__dirname, 'public/manager')));
app.get('/manager', (req, res) => res.redirect('/manager/'));

// ── API Key Auth ─────────────────────────────────────────────────────────────
app.use((req, res, next) => {
    if (req.path === '/health' || req.path.startsWith('/manager')) return next();
    const key = req.headers['apikey'] || req.headers['authorization']?.replace('Bearer ', '');
    if (!key || key !== config.GLOBAL_API_KEY) {
        return res.status(401).json({ status: 401, error: 'Unauthorized', message: 'Invalid or missing API key (header: apikey)' });
    }
    next();
});

// ── Routes ───────────────────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', version: '1.0.0-fix' }));

app.use('/instance', instanceRoutes);
app.use('/message', messageRoutes);
app.use('/webhook', webhookRoutes);
app.use('/chat', chatRoutes);

// ── 404 ──────────────────────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ status: 404, error: 'Not Found' }));

// ── Error handler ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
    logger.error(err, 'unhandled error');
    res.status(500).json({ status: 500, error: 'Internal Server Error', message: err.message });
});

module.exports = app;
