const express = require('express');
const router = express.Router();
const cm = require('../whatsapp/connectionManager');
const msgService = require('../services/messageService');
const logger = require('../logger');

// Helper: get connected socket or return 400
function getSock(instanceName, res) {
    try {
        const inst = cm.getInstance(instanceName);
        if (inst.status !== 'open') {
            res.status(400).json({ status: 400, error: `Instance "${instanceName}" is not connected (status: ${inst.status})` });
            return null;
        }
        return inst.sock;
    } catch (err) {
        res.status(404).json({ status: 404, error: err.message });
        return null;
    }
}

// ── POST /message/sendText/:instance ──────────────────────────────────────────
// Body: { number, text }
router.post('/sendText/:instanceName', async (req, res) => {
    const sock = getSock(req.params.instanceName, res);
    if (!sock) return;
    try {
        const result = await msgService.sendText(sock, req.body);
        res.json({ status: 'sent', key: result?.key });
    } catch (err) { logger.error(err); res.status(400).json({ status: 400, error: err.message }); }
});

// ── POST /message/sendButtons/:instance ───────────────────────────────────────
// Body: { number, title, description, footer?, thumbnailUrl?, mediaType?,
//         buttons: [{type, displayText, id|url|phoneNumber|copyCode}] }
router.post('/sendButtons/:instanceName', async (req, res) => {
    const sock = getSock(req.params.instanceName, res);
    if (!sock) return;
    try {
        const result = await msgService.sendButtons(sock, req.body);
        res.json({ status: 'sent', key: result?.key });
    } catch (err) { logger.error(err); res.status(400).json({ status: 400, error: err.message }); }
});

// ── POST /message/sendList/:instance ──────────────────────────────────────────
// Body: { number, title, description, footer?, buttonText, sections[] }
router.post('/sendList/:instanceName', async (req, res) => {
    const sock = getSock(req.params.instanceName, res);
    if (!sock) return;
    try {
        const result = await msgService.sendList(sock, req.body);
        res.json({ status: 'sent', key: result?.key });
    } catch (err) { logger.error(err); res.status(400).json({ status: 400, error: err.message }); }
});

// ── POST /message/sendCarousel/:instance ──────────────────────────────────────
// Body: { number, cards[] }
router.post('/sendCarousel/:instanceName', async (req, res) => {
    const sock = getSock(req.params.instanceName, res);
    if (!sock) return;
    try {
        const result = await msgService.sendCarousel(sock, req.body);
        res.json({ status: 'sent', key: result?.key });
    } catch (err) { logger.error(err); res.status(400).json({ status: 400, error: err.message }); }
});

// ── POST /message/sendMedia/:instance ─────────────────────────────────────────
// Body: { number, mediaType ("image"|"video"|"document"), mediaUrl, caption?,
//         buttons?, fileName?, mimetype? }
router.post('/sendMedia/:instanceName', async (req, res) => {
    const sock = getSock(req.params.instanceName, res);
    if (!sock) return;
    try {
        const result = await msgService.sendMedia(sock, req.body);
        res.json({ status: 'sent', key: result?.key });
    } catch (err) { logger.error(err); res.status(400).json({ status: 400, error: err.message }); }
});

// ── POST /message/sendWhatsAppAudio/:instance ─────────────────────────────────
// Body: { number, audioUrl, ptt? }
router.post('/sendWhatsAppAudio/:instanceName', async (req, res) => {
    const sock = getSock(req.params.instanceName, res);
    if (!sock) return;
    try {
        const result = await msgService.sendAudio(sock, req.body);
        res.json({ status: 'sent', key: result?.key });
    } catch (err) { logger.error(err); res.status(400).json({ status: 400, error: err.message }); }
});

// ── POST /message/sendLocation/:instance ─────────────────────────────────────
// Body: { number, lat, lng, name?, address? }
router.post('/sendLocation/:instanceName', async (req, res) => {
    const sock = getSock(req.params.instanceName, res);
    if (!sock) return;
    try {
        const result = await msgService.sendLocation(sock, req.body);
        res.json({ status: 'sent', key: result?.key });
    } catch (err) { logger.error(err); res.status(400).json({ status: 400, error: err.message }); }
});

// ── POST /message/sendContact/:instance ──────────────────────────────────────
// Body: { number, contact: { fullName, phoneNumber, organization? } }
router.post('/sendContact/:instanceName', async (req, res) => {
    const sock = getSock(req.params.instanceName, res);
    if (!sock) return;
    try {
        const result = await msgService.sendContact(sock, req.body);
        res.json({ status: 'sent', key: result?.key });
    } catch (err) { logger.error(err); res.status(400).json({ status: 400, error: err.message }); }
});

// ── POST /message/sendSticker/:instance ──────────────────────────────────────
// Body: { number, stickerUrl }
router.post('/sendSticker/:instanceName', async (req, res) => {
    const sock = getSock(req.params.instanceName, res);
    if (!sock) return;
    try {
        const result = await msgService.sendSticker(sock, req.body);
        res.json({ status: 'sent', key: result?.key });
    } catch (err) { logger.error(err); res.status(400).json({ status: 400, error: err.message }); }
});

// ── POST /message/sendReaction/:instance ─────────────────────────────────────
// Body: { number, key: { id, fromMe, remoteJid }, reaction }
router.post('/sendReaction/:instanceName', async (req, res) => {
    const sock = getSock(req.params.instanceName, res);
    if (!sock) return;
    try {
        const result = await msgService.sendReaction(sock, req.body);
        res.json({ status: 'sent', key: result?.key });
    } catch (err) { logger.error(err); res.status(400).json({ status: 400, error: err.message }); }
});

module.exports = router;
