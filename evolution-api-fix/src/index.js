/**
 * index.js — Entry point
 * Starts the Express server and restores WhatsApp sessions.
 */

const config = require('./config');
const logger = require('./logger');
const app = require('./app');
const cm = require('./whatsapp/connectionManager');

async function main() {
    // Restore sessions persisted on disk
    logger.info('Restoring existing WhatsApp sessions...');
    await cm.restoreSessions();

    // Start HTTP server
    app.listen(config.PORT, () => {
        logger.info(`🚀 Evolution API Fix running on port ${config.PORT}`);
        logger.info(`   Auth header : apikey: <your-key>`);
        logger.info(`   Health check: GET /health`);
    });
}

main().catch(err => {
    logger.error(err, 'Fatal startup error');
    process.exit(1);
});
