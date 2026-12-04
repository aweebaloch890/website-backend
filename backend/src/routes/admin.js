const express = require('express');
const { authRequired, requireRole, ownerOnly, requirePermission, PERMISSIONS } = require('../middleware/auth');
const { isMemory, getMemory, nextId } = require('../utils/db');
const config = require('../config');

const router = express.Router();

router.use(authRequired);
router.use(requireRole('owner', 'admin', 'gang_leader', 'department_leader'));

// ---------- Dashboard stats ----------
router.get('/dashboard', (req, res) => {
  if (!isMemory()) return res.status(503).json({ error: 'DB not ready' });
  const m = getMemory();

  const pendingApps = m.applications.filter((a) => a.status === 'pending' || a.status === 'under_review').length;
  const accepted = m.applications.filter((a) => a.status === 'accepted').length;
  const rejected = m.applications.filter((a) => a.status === 'rejected').length;

  res.json({
    totalPlayers: m.users.filter((u) => u.role === 'player').length,
    onlinePlayers: config.demoMode ? Math.floor(Math.random() * 40) + 12 : null,
    serverStatus: config.demoMode ? 'online' : 'unknown',
    totalGangs: m.gangs.length,
    totalDepartments: m.departments.length,
    pendingApplications: pendingApps,
    acceptedApplications: accepted,
    rejectedApplications: rejected,
    totalAdmins: m.users.filter((u) => ['owner', 'admin'].includes(u.role)).length,
    recentApplications: m.applications.slice(-8).reverse(),
    recentUsers: m.users.slice(-5).reverse().map((u) => ({
      id: u.id, display_name: u.display_name, role: u.role, created_at: u.created_at,
    })),
    discordConnected: !!config.discord.botToken,
    fivemConnected: !!config.fivem.statusUrl,
    databaseMode: isMemory() ? 'demo-memory' : 'mariadb',
  });
});

// ---------- Site Settings ----------
router.get('/settings', requireRole('owner', 'admin'), (req, res) => {
  const m = getMemory();
  res.json(m.site_settings || {});
});

router.put('/settings', ownerOnly, (req, res) => {
  const m = getMemory();
  m.site_settings = { ...m.site_settings, ...req.body };
  res.json({ ok: true, settings: m.site_settings });
});

// ---------- Departments ----------
router.get('/departments', (req, res) => {
  res.json(getMemory().departments);
});

router.post('/departments', requirePermission('manage_departments'), (req, res) => {
  const m = getMemory();
  const id = nextId('departments');
  const dept = {
    id,
    slug: (req.body.slug || req.body.name || '').toLowerCase().replace(/\s+/g, '-'),
    name: req.body.name,
    description: req.body.description || '',
    color: req.body.color || '#3b82f6',
    is_active: 1,
    sort_order: m.departments.length,
    requirements: req.body.requirements || '',
    created_at: new Date().toISOString(),
  };
  m.departments.push(dept);
  res.status(201).json(dept);
});

router.put('/departments/:id', requirePermission('manage_departments'), (req, res) => {
  const m = getMemory();
  const dept = m.departments.find((d) => d.id === parseInt(req.params.id, 10));
  if (!dept) return res.status(404).json({ error: 'Not found' });
  Object.assign(dept, req.body, { updated_at: new Date().toISOString() });
  res.json(dept);
});

router.delete('/departments/:id', requirePermission('manage_departments'), (req, res) => {
  const m = getMemory();
  const idx = m.departments.findIndex((d) => d.id === parseInt(req.params.id, 10));
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  m.departments.splice(idx, 1);
  res.json({ ok: true });
});

// ---------- Gangs ----------
router.get('/gangs', (req, res) => {
  res.json(getMemory().gangs);
});

router.post('/gangs', requirePermission('manage_gangs'), (req, res) => {
  const m = getMemory();
  const id = nextId('gangs');
  const gang = {
    id,
    slug: (req.body.slug || req.body.name || '').toLowerCase().replace(/\s+/g, '-'),
    name: req.body.name,
    description: req.body.description || '',
    category: req.body.category === 'legal' ? 'legal' : 'illegal',
    color: req.body.color || '#ef4444',
    is_active: 1,
    member_count: 0,
    requirements: req.body.requirements || '',
    created_at: new Date().toISOString(),
  };
  m.gangs.push(gang);
  res.status(201).json(gang);
});

router.put('/gangs/:id', requirePermission('manage_gangs'), (req, res) => {
  const m = getMemory();
  const gang = m.gangs.find((g) => g.id === parseInt(req.params.id, 10));
  if (!gang) return res.status(404).json({ error: 'Not found' });
  Object.assign(gang, req.body, { updated_at: new Date().toISOString() });
  res.json(gang);
});

router.delete('/gangs/:id', requirePermission('manage_gangs'), (req, res) => {
  const m = getMemory();
  const idx = m.gangs.findIndex((g) => g.id === parseInt(req.params.id, 10));
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  m.gangs.splice(idx, 1);
  res.json({ ok: true });
});

// ---------- Applications ----------
router.get('/applications', (req, res) => {
  const m = getMemory();
  let apps = [...m.applications];
  if (req.query.status) apps = apps.filter((a) => a.status === req.query.status);
  if (req.query.type) apps = apps.filter((a) => a.application_type === req.query.type);
  // Enrich with user display names
  apps = apps.map((a) => {
    const user = m.users.find((u) => u.id === a.user_id);
    return { ...a, applicant: user ? { id: user.id, display_name: user.display_name, discord_username: user.discord_username } : null };
  });
  res.json(apps.reverse());
});

router.patch('/applications/:id', requirePermission('manage_legal_applications', 'manage_gang_applications'), (req, res) => {
  const m = getMemory();
  const app = m.applications.find((a) => a.id === parseInt(req.params.id, 10));
  if (!app) return res.status(404).json({ error: 'Not found' });

  const prev = app.status;
  if (req.body.status) app.status = req.body.status;
  if (req.body.admin_notes !== undefined) app.admin_notes = req.body.admin_notes;
  if (req.body.decision_reason !== undefined) app.decision_reason = req.body.decision_reason;
  if (['accepted', 'rejected'].includes(app.status)) {
    app.decided_by = req.user.id;
    app.decided_at = new Date().toISOString();
  }
  app.updated_at = new Date().toISOString();

  m.application_history.push({
    id: nextId('application_history'),
    application_id: app.id,
    actor_id: req.user.id,
    from_status: prev,
    to_status: app.status,
    note: req.body.decision_reason || req.body.admin_notes,
    created_at: new Date().toISOString(),
  });

  // Demo notification to applicant
  m.notifications.push({
    id: nextId('notifications'),
    user_id: app.user_id,
    title: `Application ${app.status}`,
    body: `Your ${app.application_type} application is now ${app.status}.`,
    type: 'application',
    is_read: 0,
    created_at: new Date().toISOString(),
  });

  res.json(app);
});

// ---------- Players ----------
router.get('/players', requirePermission('manage_players'), (req, res) => {
  const m = getMemory();
  const players = m.users.map((u) => ({
    id: u.id,
    email: u.email,
    display_name: u.display_name,
    role: u.role,
    discord_id: u.discord_id,
    discord_username: u.discord_username,
    is_active: u.is_active,
    is_banned: u.is_banned,
    ban_reason: u.ban_reason,
    created_at: u.created_at,
  }));
  res.json(players);
});

router.post('/players/:id/ban', requirePermission('manage_bans'), (req, res) => {
  const m = getMemory();
  const user = m.users.find((u) => u.id === parseInt(req.params.id, 10));
  if (!user) return res.status(404).json({ error: 'Not found' });
  if (user.role === 'owner') return res.status(403).json({ error: 'Cannot ban owner' });
  user.is_banned = 1;
  user.ban_reason = req.body.reason || 'No reason provided';
  user.ban_expires_at = req.body.expires_at || null;
  res.json({ ok: true, user: { id: user.id, is_banned: 1, ban_reason: user.ban_reason } });
});

router.post('/players/:id/unban', requirePermission('manage_bans'), (req, res) => {
  const m = getMemory();
  const user = m.users.find((u) => u.id === parseInt(req.params.id, 10));
  if (!user) return res.status(404).json({ error: 'Not found' });
  user.is_banned = 0;
  user.ban_reason = null;
  user.ban_expires_at = null;
  res.json({ ok: true });
});

// ---------- News / Posts ----------
router.get('/posts', (req, res) => {
  res.json(getMemory().posts);
});

router.post('/posts', requirePermission('manage_news'), (req, res) => {
  const m = getMemory();
  const id = nextId('posts');
  const post = {
    id,
    type: req.body.type || 'news',
    title: req.body.title,
    slug: (req.body.slug || req.body.title || '').toLowerCase().replace(/\s+/g, '-'),
    content: req.body.content || '',
    excerpt: req.body.excerpt || '',
    is_published: req.body.is_published ? 1 : 0,
    is_featured: req.body.is_featured ? 1 : 0,
    published_at: req.body.is_published ? new Date().toISOString() : null,
    author_id: req.user.id,
    created_at: new Date().toISOString(),
  };
  m.posts.push(post);
  res.status(201).json(post);
});

// ---------- Store ----------
router.get('/store', (req, res) => {
  res.json(getMemory().store_packages);
});

// ---------- Staff (Owner only) ----------
router.get('/staff', ownerOnly, (req, res) => {
  const staff = getMemory().users.filter((u) => ['owner', 'admin'].includes(u.role));
  res.json(staff.map((u) => ({
    id: u.id, email: u.email, display_name: u.display_name, role: u.role, permissions: u.permissions || [],
  })));
});

router.get('/permissions/list', ownerOnly, (req, res) => {
  res.json(PERMISSIONS);
});

// ---------- Activity logs (demo) ----------
router.get('/logs', requireRole('owner', 'admin'), (req, res) => {
  res.json(getMemory().activity_logs.slice(-50).reverse());
});

module.exports = router;
