/**
 * Database layer with graceful fallback to in-memory demo store
 * when MariaDB is unavailable (DEMO_MODE or connection failure).
 */
const mysql = require('mysql2/promise');
const config = require('../config');

let pool = null;
let useMemory = false;

const memory = {
  users: [],
  admin_permissions: [],
  site_settings: {},
  media: [],
  departments: [],
  department_members: [],
  gangs: [],
  gang_members: [],
  applications: [],
  application_history: [],
  posts: [],
  store_packages: [],
  notifications: [],
  activity_logs: [],
  discord_announcements: [],
  _ids: {},
};

function nextId(table) {
  memory._ids[table] = (memory._ids[table] || 0) + 1;
  return memory._ids[table];
}

async function initDb() {
  if (config.demoMode) {
    console.log('[DB] DEMO_MODE=true → using in-memory store');
    useMemory = true;
    return;
  }

  try {
    pool = mysql.createPool({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      waitForConnections: true,
      connectionLimit: 10,
      namedPlaceholders: true,
    });
    await pool.query('SELECT 1');
    console.log('[DB] Connected to MariaDB');
    useMemory = false;
  } catch (err) {
    pool = null;
    if (!config.demoMode) {
      useMemory = false;
      throw new Error(`MariaDB connection failed while DEMO_MODE is disabled: ${err.message}`);
    }
    console.warn('[DB] MariaDB unavailable in demo mode; using temporary in-memory data:', err.message);
    useMemory = true;
  }
}

async function query(sql, params = {}) {
  if (useMemory) {
    throw new Error('Memory store does not support raw SQL. Use service helpers.');
  }
  const [rows] = await pool.execute(sql, params);
  return rows;
}

function isMemory() {
  return useMemory;
}

function getMemory() {
  return memory;
}

function getPool() {
  return pool;
}

module.exports = {
  initDb,
  query,
  isMemory,
  getMemory,
  getPool,
  nextId,
};
