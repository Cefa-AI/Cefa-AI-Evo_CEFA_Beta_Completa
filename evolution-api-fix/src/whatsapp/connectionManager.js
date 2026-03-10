const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore,
    makeInMemoryStore,
    proto,
} = require('@whiskeysockets/baileys');
const path = require('path');
const fs = require('fs');
const pino = require('pino');
const NodeCache = require('node-cache');
const config = require('../config');
const logger = require('../logger');
const webhookService = require('../services/webhookService');

// In-memory store of active instances
const instances = new Map();

// Cache for message retry counts
const msgRetryCounterCache = new NodeCache({ stdTTL: 300 });

async function createInstance(instanceName) {
    if (instances.has(instanceName)) {
        throw new Error(`Instance "${instanceName}" already exists`);
    }

    const sessionDir = path.join(config.SESSIONS_DIR, instanceName);
    fs.mkdirSync(sessionDir, { recursive: true });

    const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
    const { version, isLatest } = await fetchLatestBaileysVersion();

    logger.info({ instanceName, version, isLatest }, 'Baileys version loaded');

    const store = makeInMemoryStore({
        logger: pino({ level: 'silent' }),
    });

    const instanceData = {
        sock: null,
        store,
        qr: null,
        status: 'connecting',
        instanceName,
    };
    instances.set(instanceName, instanceData);

    const sock = makeWASocket({
        version,
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' })),
        },
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        msgRetryCounterCache,
        generateHighQualityLinkPreview: true,
        browser: ['Evolution API Fix', 'Chrome', '114.0'],
    });

    store.bind(sock.ev);
    instanceData.sock = sock;

    // ── Events ──────────────────────────────────────────────────────────────────
    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            instanceData.qr = qr;
            instanceData.status = 'qr';
            logger.info({ instanceName }, 'QR code generated');
            webhookService.dispatch(instanceName, 'qrcode.updated', { qrcode: qr });
        }

        if (connection === 'close') {
            const code = lastDisconnect?.error?.output?.statusCode;
            const reason = DisconnectReason[code] || code;
            logger.warn({ instanceName, reason }, 'Connection closed');
            instanceData.status = 'close';
            webhookService.dispatch(instanceName, 'connection.update', { state: 'close', statusReason: code });

            if (code !== DisconnectReason.loggedOut) {
                instanceData.status = 'connecting';
                setTimeout(() => reconnectInstance(instanceName), 5000);
            } else {
                instanceData.status = 'close';
                logger.info({ instanceName }, 'Logged out — session removed');
                deleteSession(instanceName);
            }
        }

        if (connection === 'open') {
            instanceData.qr = null;
            instanceData.status = 'open';
            logger.info({ instanceName }, '✅ WhatsApp connected!');
            webhookService.dispatch(instanceName, 'connection.update', { state: 'open' });
        }
    });

    // ── Incoming messages → Webhook ──────────────────────────────────────────
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        for (const msg of messages) {
            if (msg.key?.fromMe) continue; // skip own messages
            logger.debug({ instanceName, from: msg.key?.remoteJid }, 'Message received');
            await webhookService.dispatch(instanceName, 'messages.upsert', {
                type,
                messages: [msg],
            });
        }
    });

    // ── Message status updates ───────────────────────────────────────────────
    sock.ev.on('messages.update', async (updates) => {
        webhookService.dispatch(instanceName, 'messages.update', updates);
    });

    return instanceData;
}

async function reconnectInstance(instanceName) {
    if (!instances.has(instanceName)) return;
    logger.info({ instanceName }, 'Reconnecting...');
    instances.delete(instanceName);
    await createInstance(instanceName);
}

function getInstance(instanceName) {
    const instance = instances.get(instanceName);
    if (!instance) throw new Error(`Instance "${instanceName}" not found`);
    return instance;
}

function getInstanceStatus(instanceName) {
    const instance = instances.get(instanceName);
    if (!instance) return null;
    return { instanceName, status: instance.status, hasQr: !!instance.qr };
}

function getAllInstances() {
    const result = [];
    for (const [name, data] of instances.entries()) {
        result.push({ instanceName: name, status: data.status });
    }
    return result;
}

function deleteSession(instanceName) {
    const instance = instances.get(instanceName);
    if (instance?.sock) {
        try { instance.sock.ev.removeAllListeners(); } catch (_) { }
        try { instance.sock.ws?.close(); } catch (_) { }
    }
    instances.delete(instanceName);

    const sessionDir = path.join(config.SESSIONS_DIR, instanceName);
    if (fs.existsSync(sessionDir)) {
        fs.rmSync(sessionDir, { recursive: true, force: true });
        logger.info({ instanceName }, 'Session directory removed');
    }
}

async function logoutInstance(instanceName) {
    const instance = instances.get(instanceName);
    if (!instance) throw new Error(`Instance "${instanceName}" not found`);
    try { await instance.sock?.logout(); } catch (_) { }
    instance.status = 'close';
    instances.delete(instanceName);
    logger.info({ instanceName }, 'Logged out');
}

async function restartInstance(instanceName) {
    if (!instances.has(instanceName)) throw new Error(`Instance "${instanceName}" not found`);
    logger.info({ instanceName }, 'Restarting...');
    const instance = instances.get(instanceName);
    try { instance.sock?.ev.removeAllListeners(); } catch (_) { }
    try { instance.sock?.ws?.close(); } catch (_) { }
    instances.delete(instanceName);
    await createInstance(instanceName);
}

function getQr(instanceName) {
    const instance = instances.get(instanceName);
    if (!instance) throw new Error(`Instance "${instanceName}" not found`);
    return instance.qr;
}

async function restoreSessions() {
    const sessionsDir = config.SESSIONS_DIR;
    if (!fs.existsSync(sessionsDir)) return;

    const dirs = fs.readdirSync(sessionsDir, { withFileTypes: true })
        .filter(d => d.isDirectory() && !d.name.startsWith('_'))
        .map(d => d.name);

    for (const name of dirs) {
        logger.info({ instanceName: name }, 'Restoring session...');
        await createInstance(name).catch(err =>
            logger.error({ err, instanceName: name }, 'Failed to restore session')
        );
    }
}

module.exports = {
    createInstance,
    getInstance,
    getInstanceStatus,
    getAllInstances,
    deleteSession,
    logoutInstance,
    restartInstance,
    getQr,
    restoreSessions,
};
