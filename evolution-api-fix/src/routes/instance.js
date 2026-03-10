const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');
const cm = require('../whatsapp/connectionManager');
const logger = require('../logger');

// POST /instance/create/:instanceName
router.post('/create/:instanceName', async (req, res) => {
    const { instanceName } = req.params;
    try {
        await cm.createInstance(instanceName);
        res.json({ status: 'created', instanceName, message: 'Fetch QR at /instance/qr/:instanceName' });
    } catch (err) {
        logger.error(err);
        res.status(400).json({ status: 400, error: err.message });
    }
});

// GET /instance/qr/:instanceName → base64 PNG
router.get('/qr/:instanceName', async (req, res) => {
    const { instanceName } = req.params;
    try {
        const qr = cm.getQr(instanceName);
        if (!qr) return res.json({ status: 'no-qr', message: 'Already connected or QR not ready' });
        const base64 = await QRCode.toDataURL(qr);
        res.json({ instanceName, qr: base64 });
    } catch (err) {
        res.status(404).json({ status: 404, error: err.message });
    }
});

// GET /instance/status/:instanceName
router.get('/status/:instanceName', (req, res) => {
    const status = cm.getInstanceStatus(req.params.instanceName);
    if (!status) return res.status(404).json({ status: 404, error: 'Instance not found' });
    res.json(status);
});

// GET /instance/connectionState/:instanceName
router.get('/connectionState/:instanceName', (req, res) => {
    const { instanceName } = req.params;
    const status = cm.getInstanceStatus(instanceName);
    if (!status) return res.status(404).json({ status: 404, error: 'Instance not found' });
    res.json({
        instance: { instanceName, state: status.status },
    });
});

// GET /instance/all  (alias: fetchInstances)
router.get('/all', (req, res) => res.json(cm.getAllInstances()));
router.get('/fetchInstances', (req, res) => res.json(cm.getAllInstances()));

// DELETE /instance/delete/:instanceName  → remove session + disconnect
router.delete('/delete/:instanceName', (req, res) => {
    const { instanceName } = req.params;
    try {
        cm.deleteSession(instanceName);
        res.json({ status: 'deleted', instanceName });
    } catch (err) {
        res.status(404).json({ status: 404, error: err.message });
    }
});

// DELETE /instance/logout/:instanceName  → disconnect only (keep session files)
router.delete('/logout/:instanceName', async (req, res) => {
    const { instanceName } = req.params;
    try {
        await cm.logoutInstance(instanceName);
        res.json({ status: 'logged_out', instanceName });
    } catch (err) {
        res.status(404).json({ status: 404, error: err.message });
    }
});

// PUT /instance/restart/:instanceName
router.put('/restart/:instanceName', async (req, res) => {
    const { instanceName } = req.params;
    try {
        await cm.restartInstance(instanceName);
        res.json({ status: 'restarting', instanceName });
    } catch (err) {
        res.status(404).json({ status: 404, error: err.message });
    }
});

module.exports = router;
