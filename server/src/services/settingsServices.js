const pool = require('../config/db');
let settingsCache = null;
let lastCacheTimestamp = null;
const CACHE_DURATION =  60 * 1000; 
async function getSettings() {
    const now = Date.now();
    if(settingsCache  && lastCacheTimestamp && (now - lastCacheTimestamp < CACHE_DURATION)){
        return settingsCache;
    }
    const result = await pool.query('SELECT * FROM system_settings where is_active = true;');
    const settings = {};
    result.rows.forEach(row => {
        settings[row.key] = row.value;
    });
    settingsCache = settings;
    lastCacheTimestamp = now;
    return settingsCache;
}
module.exports = {getSettings};
