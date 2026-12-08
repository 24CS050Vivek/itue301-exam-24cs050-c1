const NodeCache = require('node-cache');

// In-memory cache with a 60-second TTL
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

// One key for the doctor list, so invalidation is a single cache.del(DOCTORS_KEY)
const DOCTORS_KEY = 'doctors:all';

module.exports = { cache, DOCTORS_KEY };
