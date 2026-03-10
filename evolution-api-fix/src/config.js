require('dotenv').config();

module.exports = {
    PORT: process.env.PORT || 8080,
    GLOBAL_API_KEY: process.env.GLOBAL_API_KEY || 'change-me-in-production',
    SESSIONS_DIR: process.env.SESSIONS_DIR || './sessions',
    LOG_LEVEL: process.env.LOG_LEVEL || 'info',
};
