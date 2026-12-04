/**
 * Seeds the in-memory store with realistic Toronto Roleplay demo data
 * so every admin panel section has content.
 */
const bcrypt = require('bcryptjs');
const { getMemory, nextId } = require('../utils/db');
const config = require('../config');
const crypto = require('crypto');

async function seedDemo() {
  const m = getMemory();
  if (m.users.length > 0) return; // already seeded

  const ownerHash = await bcrypt.hash(config.ownerBootstrap.password, 10);
  const demoAdminPassword = config.env === 'production'
    ? crypto.randomBytes(32).toString('hex')
    : 'AdminDemo123!';
  const adminHash = await bcrypt.hash(demoAdminPassword, 10);
  const playerHash = await bcrypt.hash('PlayerDemo123!', 10);

  // Owner
  const ownerId = nextId('users');
  m.users.push({
    id: ownerId,
    email: config.ownerBootstrap.email,
    password_hash: ownerHash,
    display_name: config.ownerBootstrap.displayName,
    role: 'owner',
    discord_id: '100000000000000001',
    discord_username: 'TorontoOwner',
    is_active: 1,
    is_banned: 0,
    created_at: new Date().toISOString(),
  });

  // Demo Admin
  const adminId = nextId('users');
  m.users.push({
    id: adminId,
    email: 'admin@torontoroleplay.com',
    password_hash: adminHash,
    display_name: 'City Admin',
    role: 'admin',
    discord_id: '100000000000000002',
    discord_username: 'CityAdmin',
    is_active: 1,
    is_banned: 0,
    created_at: new Date().toISOString(),
    permissions: [
      'manage_media', 'manage_news', 'manage_departments',
      'manage_legal_applications', 'manage_gang_applications',
      'manage_gangs', 'manage_players', 'manage_website_content',
    ],
  });

  // Demo players
  for (let i = 1; i <= 8; i++) {
    const id = nextId('users');
    m.users.push({
      id,
      email: `player${i}@demo.torontoroleplay.com`,
      password_hash: playerHash,
      display_name: `Player ${i}`,
      role: 'player',
      discord_id: `20000000000000000${i}`,
      discord_username: `Player${i}`,
      is_active: 1,
      is_banned: 0,
      created_at: new Date().toISOString(),
    });
  }

  // Site settings
  m.site_settings = {
    site_name: 'TORONTO ROLEPLAY',
    site_tagline: 'Welcome to the City',
    hero_title: 'TORONTO ROLEPLAY',
    hero_subtitle: 'Your story starts in the city that never sleeps.',
    discord_invite: 'https://discord.gg/toronto-roleplay',
    fivem_connect: 'connect cfx.re/join/demo',
    maintenance_mode: 'false',
    primary_color: '#0ea5e9',
    accent_color: '#f59e0b',
    logo_url: '/assets/images/ruin-logo-256.webp',
  };

  // Departments
  const depts = [
    { slug: 'police', name: 'Police Department', color: '#3b82f6', description: 'Protect and serve the City of Toronto.' },
    { slug: 'justice', name: 'Justice Department', color: '#8b5cf6', description: 'Uphold the law and the courts.' },
    { slug: 'mechanic', name: 'Mechanic Department', color: '#f59e0b', description: 'Keep the city moving.' },
    { slug: 'government', name: 'Government Department', color: '#10b981', description: 'City administration and services.' },
    { slug: 'ems', name: 'EMS Department', color: '#ef4444', description: 'Emergency medical services.' },
    { slug: 'news', name: 'News Department', color: '#ec4899', description: 'Report the stories of the city.' },
  ];
  depts.forEach((d, i) => {
    m.departments.push({
      id: nextId('departments'),
      ...d,
      is_active: 1,
      sort_order: i,
      logo_url: null,
      banner_url: null,
      uniform_url: null,
      requirements: 'Must be 18+, pass interview, and follow server rules.',
      created_at: new Date().toISOString(),
    });
  });

  // Gangs
  const gangs = [
    { slug: 'ballas', name: 'Ballas', category: 'illegal', color: '#a855f7', description: 'East side crew.' },
    { slug: 'families', name: 'The Families', category: 'illegal', color: '#22c55e', description: 'Grove Street pride.' },
    { slug: 'vagos', name: 'Los Santos Vagos', category: 'illegal', color: '#eab308', description: 'Yellow flag.' },
    { slug: 'lost-mc', name: 'The Lost MC', category: 'illegal', color: '#78716c', description: 'Motorcycle club.' },
    { slug: 'triads', name: 'Triads', category: 'illegal', color: '#dc2626', description: 'Organized crime syndicate.' },
    { slug: 'legal-security', name: 'City Security Co.', category: 'legal', color: '#0ea5e9', description: 'Licensed private security.' },
  ];
  gangs.forEach((g) => {
    m.gangs.push({
      id: nextId('gangs'),
      ...g,
      is_active: 1,
      member_count: Math.floor(Math.random() * 12) + 3,
      logo_url: null,
      banner_url: null,
      requirements: 'Active RP, Discord linked, interview required.',
      created_at: new Date().toISOString(),
    });
  });

  // Sample applications
  const types = ['whitelist', 'police', 'ems', 'illegal_gang', 'legal_gang'];
  for (let i = 0; i < 12; i++) {
    const uid = m.users[2 + (i % 8)].id;
    m.applications.push({
      id: nextId('applications'),
      application_type: types[i % types.length],
      target_id: i % 2 === 0 ? m.departments[0].id : m.gangs[0].id,
      user_id: uid,
      answers: {
        character_name: `Character ${i + 1}`,
        experience: '2 years of serious RP',
        why_join: 'I want to contribute to the community and grow my character.',
        discord: m.users.find((u) => u.id === uid)?.discord_username,
      },
      status: ['pending', 'under_review', 'accepted', 'rejected'][i % 4],
      created_at: new Date(Date.now() - i * 86400000).toISOString(),
    });
  }

  // News posts
  m.posts.push(
    {
      id: nextId('posts'),
      type: 'news',
      title: 'Welcome to Toronto Roleplay',
      slug: 'welcome-to-toronto-roleplay',
      content: '<p>The city is open. Create your character, find your people, and write your story.</p>',
      excerpt: 'The city is open.',
      is_published: 1,
      is_featured: 1,
      published_at: new Date().toISOString(),
      author_id: ownerId,
      created_at: new Date().toISOString(),
    },
    {
      id: nextId('posts'),
      type: 'announcement',
      title: 'Server Rules Update',
      slug: 'server-rules-update',
      content: '<p>Please review the updated rules in the Rules section.</p>',
      excerpt: 'Rules have been updated.',
      is_published: 1,
      is_featured: 0,
      published_at: new Date().toISOString(),
      author_id: adminId,
      created_at: new Date().toISOString(),
    }
  );

  // Store packages
  m.store_packages.push(
    { id: nextId('store_packages'), name: 'Starter Coins', description: '1,000 coins', price_cents: 499, coins: 1000, is_active: 1, is_featured: 0, sort_order: 1 },
    { id: nextId('store_packages'), name: 'City Pack', description: '5,000 coins + VIP tag', price_cents: 1999, coins: 5000, is_active: 1, is_featured: 1, sort_order: 2 },
    { id: nextId('store_packages'), name: 'Toronto Elite', description: '15,000 coins + exclusive vehicle', price_cents: 4999, coins: 15000, is_active: 1, is_featured: 1, sort_order: 3 }
  );

  console.log('[SEED] Demo data loaded. Owner login:', config.ownerBootstrap.email);
}

module.exports = { seedDemo };
