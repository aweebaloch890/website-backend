const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { isMemory, getMemory, nextId } = require('../utils/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      display_name: user.display_name,
      permissions: user.permissions || [],
    },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    let user;
    if (isMemory()) {
      user = getMemory().users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    } else {
      // Real DB path would go here
      return res.status(503).json({ error: 'Database not configured. Use DEMO_MODE.' });
    }

    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    if (user.is_banned) {
      return res.status(403).json({ error: 'Account is banned', reason: user.ban_reason });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        display_name: user.display_name,
        role: user.role,
        permissions: user.permissions || [],
        discord_id: user.discord_id,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// POST /api/auth/register (players)
router.post('/register', async (req, res) => {
  try {
    const { email, password, display_name } = req.body;
    if (!email || !password || !display_name) {
      return res.status(400).json({ error: 'email, password, display_name required' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    if (isMemory()) {
      const m = getMemory();
      if (m.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        return res.status(409).json({ error: 'Email already registered' });
      }
      const hash = await bcrypt.hash(password, 10);
      const id = nextId('users');
      const user = {
        id,
        email,
        password_hash: hash,
        display_name,
        role: 'player',
        is_active: 1,
        is_banned: 0,
        created_at: new Date().toISOString(),
      };
      m.users.push(user);
      const token = signToken(user);
      return res.status(201).json({
        token,
        user: { id, email, display_name, role: 'player', permissions: [] },
      });
    }

    res.status(503).json({ error: 'Database not configured' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// GET /api/auth/me
router.get('/me', authRequired, (req, res) => {
  if (isMemory()) {
    const user = getMemory().users.find((u) => u.id === req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({
      id: user.id,
      email: user.email,
      display_name: user.display_name,
      role: user.role,
      permissions: user.permissions || [],
      discord_id: user.discord_id,
      discord_username: user.discord_username,
    });
  }
  res.status(503).json({ error: 'Database not configured' });
});

// Discord OAuth placeholders
router.get('/discord', (req, res) => {
  if (!config.discord.clientId) {
    return res.status(503).json({
      error: 'Discord OAuth not configured',
      message: 'Set DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET in backend .env',
    });
  }
  const params = new URLSearchParams({
    client_id: config.discord.clientId,
    redirect_uri: config.discord.redirectUri,
    response_type: 'code',
    scope: 'identify email guilds.join',
  });
  res.redirect(`https://discord.com/api/oauth2/authorize?${params}`);
});

router.get('/discord/callback', (req, res) => {
  res.status(501).json({
    error: 'Discord callback not fully implemented in demo',
    message: 'Exchange code for token on backend, store discord_id, issue JWT, redirect to frontend.',
  });
});

module.exports = router;
