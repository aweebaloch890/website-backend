const jwt = require('jsonwebtoken');
const config = require('../config');
const { isMemory, getMemory } = require('../utils/db');

const PERMISSIONS = [
  'manage_media',
  'manage_news',
  'manage_departments',
  'manage_legal_applications',
  'manage_gang_applications',
  'manage_gangs',
  'manage_store',
  'manage_players',
  'manage_bans',
  'manage_discord',
  'manage_website_content',
  'manage_staff',
  'manage_settings',
  'manage_theme',
  'view_logs',
];

function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : req.cookies?.token;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, config.jwt.secret);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (req.user.role === 'owner') return next();
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient role' });
    }
    next();
  };
}

function requirePermission(...perms) {
  return async (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (req.user.role === 'owner') return next();

    // In real DB we would query admin_permissions.
    // Demo / memory: check payload.permissions array if present.
    const userPerms = req.user.permissions || [];
    const ok = perms.some((p) => userPerms.includes(p));
    if (!ok) {
      return res.status(403).json({ error: 'Missing permission', required: perms });
    }
    next();
  };
}

function ownerOnly(req, res, next) {
  if (!req.user || req.user.role !== 'owner') {
    return res.status(403).json({ error: 'Owner access only' });
  }
  next();
}

module.exports = {
  authRequired,
  requireRole,
  requirePermission,
  ownerOnly,
  PERMISSIONS,
};
