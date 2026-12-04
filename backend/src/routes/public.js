const express = require('express');
const { isMemory, getMemory, nextId } = require('../utils/db');
const { authRequired } = require('../middleware/auth');
const config = require('../config');

const router = express.Router();

// Public site settings
router.get('/settings', (req, res) => {
  const settings = isMemory() ? getMemory().site_settings : {};
  // Never expose secrets
  res.json({
    site_name: settings.site_name || 'TORONTO ROLEPLAY',
    site_tagline: settings.site_tagline,
    hero_title: settings.hero_title,
    hero_subtitle: settings.hero_subtitle,
    discord_invite: settings.discord_invite,
    fivem_connect: settings.fivem_connect,
    primary_color: settings.primary_color,
    accent_color: settings.accent_color,
    logo_url: settings.logo_url,
    maintenance_mode: settings.maintenance_mode === 'true',
  });
});

// Live server status (demo or real)
router.get('/server-status', async (req, res) => {
  if (config.demoMode || !config.fivem.statusUrl) {
    return res.json({
      online: true,
      players: Math.floor(Math.random() * 48) + 8,
      maxPlayers: 64,
      hostname: 'TORONTO ROLEPLAY | Serious RP',
      demo: true,
    });
  }
  try {
    // Real implementation would fetch from FiveM status endpoint
    const response = await fetch(config.fivem.statusUrl);
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.json({ online: false, players: 0, error: 'Unable to reach server' });
  }
});

// Departments (public)
router.get('/departments', (req, res) => {
  const depts = getMemory().departments.filter((d) => d.is_active);
  res.json(depts);
});

// Gangs (public)
router.get('/gangs', (req, res) => {
  const gangs = getMemory().gangs.filter((g) => g.is_active);
  res.json(gangs);
});

// News
router.get('/news', (req, res) => {
  const posts = getMemory().posts.filter((p) => p.is_published);
  res.json(posts);
});

// Store packages
router.get('/store', (req, res) => {
  res.json(getMemory().store_packages.filter((p) => p.is_active));
});

// Submit application (authenticated player)
router.post('/applications', authRequired, (req, res) => {
  if (!isMemory()) return res.status(503).json({ error: 'DB not ready' });
  const m = getMemory();
  const id = nextId('applications');
  const app = {
    id,
    application_type: req.body.application_type || 'whitelist',
    target_id: req.body.target_id || null,
    user_id: req.user.id,
    answers: req.body.answers || {},
    status: 'pending',
    created_at: new Date().toISOString(),
  };
  m.applications.push(app);
  res.status(201).json({ ok: true, application: app });
});

// Player's own applications
router.get('/my/applications', authRequired, (req, res) => {
  const apps = getMemory().applications.filter((a) => a.user_id === req.user.id);
  res.json(apps.reverse());
});

// Notifications
router.get('/my/notifications', authRequired, (req, res) => {
  const notes = getMemory().notifications.filter((n) => n.user_id === req.user.id);
  res.json(notes.reverse());
});

module.exports = router;
