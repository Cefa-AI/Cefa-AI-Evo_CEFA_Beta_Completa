/**
 * chat.js — Chat utility routes
 *
 * PATCH /chat/markMessageAsRead/:instance
 * POST  /chat/sendPresence/:instance
 * GET   /chat/findContacts/:instance
 * GET   /chat/findMessages/:instance
 */

const express = require('express');
const router = express.Router();
const cm = require('../whatsapp/connectionManager');
const logger = require('../logger');

function getSock(instanceName, res) {
    try {
        const inst = cm.getInstance(instanceName);
        if (inst.status !== 'open') {
            res.status(400).json({ status: 400, error: `Instance "${instanceName}" is not connected (status: ${inst.status})` });
            return null;
        }
        return inst;
    } catch (err) {
        res.status(404).json({ status: 404, error: err.message });
        return null;
    }
}

// PATCH /chat/markMessageAsRead/:instanceName
// Body: { readMessages: [{ id, fromMe, remoteJid }] }
router.patch('/markMessageAsRead/:instanceName', async (req, res) => {
    const inst = getSock(req.params.instanceName, res);
    if (!inst) return;
    try {
        const { readMessages } = req.body;
        if (!Array.isArray(readMessages)) throw new Error('"readMessages" must be an array');
        await inst.sock.readMessages(readMessages);
        res.json({ status: 'read', count: readMessages.length });
    } catch (err) {
        logger.error(err);
        res.status(400).json({ status: 400, error: err.message });
    }
});

// POST /chat/sendPresence/:instanceName
// Body: { number, presence } — presence: "available"|"composing"|"recording"|"paused"
router.post('/sendPresence/:instanceName', async (req, res) => {
    const inst = getSock(req.params.instanceName, res);
    if (!inst) return;
    try {
        const { number, presence } = req.body;
        if (!number) throw new Error('"number" is required');
        const jid = `${String(number).replace(/\D/g, '')}@s.whatsapp.net`;
        await inst.sock.sendPresenceUpdate(presence || 'composing', jid);
        res.json({ status: 'sent', presence: presence || 'composing', to: jid });
    } catch (err) {
        logger.error(err);
        res.status(400).json({ status: 400, error: err.message });
    }
});

// GET /chat/findContacts/:instanceName
router.get('/findContacts/:instanceName', async (req, res) => {
    const inst = getSock(req.params.instanceName, res);
    if (!inst) return;
    try {
        const contacts = Object.values(inst.store?.contacts || {});
        res.json({ instance: req.params.instanceName, contacts });
    } catch (err) {
        logger.error(err);
        res.status(400).json({ status: 400, error: err.message });
    }
});

// GET /chat/findMessages/:instanceName?jid=5583...
router.get('/findMessages/:instanceName', async (req, res) => {
    const inst = getSock(req.params.instanceName, res);
    if (!inst) return;
    try {
        const jid = req.query.jid
            ? `${String(req.query.jid).replace(/\D/g, '')}@s.whatsapp.net`
            : null;
        const messages = inst.store?.messages;
        if (!messages) return res.json({ instance: req.params.instanceName, messages: [] });
        if (jid) {
            const msgs = messages[jid]?.array || [];
            return res.json({ instance: req.params.instanceName, jid, messages: msgs });
        }
        // Return all keys
        const keys = Object.keys(messages);
        res.json({ instance: req.params.instanceName, chats: keys });
    } catch (err) {
        logger.error(err);
        res.status(400).json({ status: 400, error: err.message });
    }
});

module.exports = router;
