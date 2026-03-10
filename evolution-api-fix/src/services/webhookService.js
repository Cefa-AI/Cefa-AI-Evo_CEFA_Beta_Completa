/**
 * webhookService.js
 *
 * Stores webhook config per instance (in a JSON file under sessions dir)
 * and dispatches events via HTTP POST (axios).
 */

const fs = require('fs');
const path = require('path');
const axios = require('axios');
const config = require('../config');
const logger = require('../logger');

const WEBHOOK_DIR = path.join(config.SESSIONS_DIR, '_webhooks');

function webhookFilePath(instanceName) {
    return path.join(WEBHOOK_DIR, `${instanceName}.json`);
}

function ensureDir() {
    fs.mkdirSync(WEBHOOK_DIR, { recursive: true });
}

/**
 * Save webhook config for an instance.
 * @param {string} instanceName
 * @param {{ url: string, events: string[], enabled: boolean, webhookByEvents?: boolean }} cfg
 */
function setWebhook(instanceName, cfg) {
    ensureDir();
    const data = {
        url: cfg.url || '',
        events: cfg.events || ['ALL'],
        enabled: cfg.enabled !== false,
        webhookByEvents: cfg.webhookByEvents || false,
    };
    fs.writeFileSync(webhookFilePath(instanceName), JSON.stringify(data, null, 2));
    return data;
}

/**
 * Get webhook config for an instance.
 */
function getWebhook(instanceName) {
    try {
        const raw = fs.readFileSync(webhookFilePath(instanceName), 'utf8');
        return JSON.parse(raw);
    } catch {
        return { url: '', events: [], enabled: false, webhookByEvents: false };
    }
}

/**
 * Dispatch an event to the configured webhook URL.
 * @param {string} instanceName
 * @param {string} event  e.g. 'messages.upsert'
 * @param {*} data
 */
async function dispatch(instanceName, event, data) {
    const cfg = getWebhook(instanceName);
    if (!cfg.enabled || !cfg.url) return;

    const hasEvent = cfg.events.includes('ALL') || cfg.events.includes(event);
    if (!hasEvent) return;

    const payload = {
        event,
        instance: instanceName,
        data,
        date_time: new Date().toISOString(),
        api_key: config.GLOBAL_API_KEY,
    };

    try {
        await axios.post(cfg.url, payload, {
            timeout: 10000,
            headers: { 'Content-Type': 'application/json' },
        });
        logger.debug({ instanceName, event }, 'Webhook dispatched');
    } catch (err) {
        logger.warn({ instanceName, event, err: err.message }, 'Webhook dispatch failed');
    }
}

module.exports = { setWebhook, getWebhook, dispatch };
