/**
 * webhook.js — Webhook routes
 *
 * PUT  /webhook/set/:instanceName   → configure webhook
 * GET  /webhook/find/:instanceName  → get webhook config
 */

const express = require('express');
const router = express.Router();
const webhookService = require('../services/webhookService');

// PUT /webhook/set/:instanceName
router.put('/set/:instanceName', (req, res) => {
    const { instanceName } = req.params;
    const { url, events, enabled, webhookByEvents } = req.body;

    if (!url) return res.status(400).json({ status: 400, error: '"url" is required' });

    const cfg = webhookService.setWebhook(instanceName, { url, events, enabled, webhookByEvents });
    res.json({ instance: instanceName, webhook: cfg });
});

// GET /webhook/find/:instanceName
router.get('/find/:instanceName', (req, res) => {
    const { instanceName } = req.params;
    const cfg = webhookService.getWebhook(instanceName);
    res.json({ instance: instanceName, webhook: cfg });
});

module.exports = router;
