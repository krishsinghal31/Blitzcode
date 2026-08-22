const redis = require('redis');
require('dotenv').config();

const redisUrl = process.env.REDIS_URL;

if (!redisUrl || redisUrl.includes('REPLACE_WITH_YOUR_REDIS_CONNECTION_URL')) {
  console.warn('[WARN] REDIS_URL is not set or contains default placeholders. Caching will be disabled.');
}

const client = redis.createClient({
  url: redisUrl && !redisUrl.includes('REPLACE_WITH_YOUR_REDIS_CONNECTION_URL') ? redisUrl : undefined
});

let isConnected = false;

client.on('error', (err) => {
  console.error('[REDIS CLIENT ERROR] Encountered issue on Redis server connection:');
  console.error(`Error Type: ${err.name}`);
  console.error(`Message: ${err.message}`);
  console.error(err.stack);
  isConnected = false;
});

client.on('connect', () => {
  console.log('[REDIS] Connecting to Redis server...');
});

client.on('ready', () => {
  console.log('[REDIS] Redis client is fully online and ready.');
  isConnected = true;
});

const connectRedis = async () => {
  try {
    if (redisUrl && !redisUrl.includes('REPLACE_WITH_YOUR_REDIS_CONNECTION_URL')) {
      await client.connect();
    }
  } catch (error) {
    console.error('[REDIS ERROR] Failed to perform initial handshake connect with Redis server:');
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    isConnected = false;
  }
};

// Caching helper utilities that safely fallback if Redis is offline
const getCache = async (key) => {
  if (!isConnected) return null;
  try {
    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error(`[REDIS ERROR] Failed to GET key "${key}":`);
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    return null;
  }
};

const setCache = async (key, value, expirySeconds = 86400) => {
  if (!isConnected) return false;
  try {
    await client.set(key, JSON.stringify(value), {
      EX: expirySeconds
    });
    return true;
  } catch (error) {
    console.error(`[REDIS ERROR] Failed to SET key "${key}":`);
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    return false;
  }
};

const delCache = async (key) => {
  if (!isConnected) return false;
  try {
    await client.del(key);
    return true;
  } catch (error) {
    console.error(`[REDIS ERROR] Failed to DELETE key "${key}":`);
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(error.stack);
    return false;
  }
};

module.exports = {
  client,
  connectRedis,
  getCache,
  setCache,
  delCache,
  isCacheOnline: () => isConnected
};
