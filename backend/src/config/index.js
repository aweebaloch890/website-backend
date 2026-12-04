require('dotenv').config();

const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  demoMode: process.env.DEMO_MODE === 'true' || process.env.DEMO_MODE === '1',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',

  jwt: {
    secret: process.env.JWT_SECRET || 'dev_only_insecure_secret_change_me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  sessionSecret: process.env.SESSION_SECRET || 'dev_session_secret',

  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'toronto_roleplay',
  },

  discord: {
    clientId: process.env.DISCORD_CLIENT_ID || '',
    clientSecret: process.env.DISCORD_CLIENT_SECRET || '',
    botToken: process.env.DISCORD_BOT_TOKEN || '',
    guildId: process.env.DISCORD_GUILD_ID || '',
    redirectUri: process.env.DISCORD_REDIRECT_URI || '',
    notificationChannelId: process.env.DISCORD_NOTIFICATION_CHANNEL_ID || '',
    gangAnnounceChannelId: process.env.DISCORD_GANG_ANNOUNCE_CHANNEL_ID || '',
  },

  fivem: {
    serverId: process.env.FIVEM_SERVER_ID || '',
    txAdminUrl: process.env.TXADMIN_API_URL || '',
    txAdminKey: process.env.TXADMIN_API_KEY || '',
    statusUrl: process.env.FIVEM_STATUS_URL || '',
  },

  upload: {
    maxSizeMb: parseInt(process.env.UPLOAD_MAX_SIZE_MB || '15', 10),
    dir: process.env.UPLOAD_DIR || './uploads',
  },

  ownerBootstrap: {
    email: process.env.OWNER_EMAIL || 'owner@torontoroleplay.com',
    password: process.env.OWNER_PASSWORD || 'ChangeMeImmediately123!',
    displayName: process.env.OWNER_DISPLAY_NAME || 'Toronto Owner',
  },
};

module.exports = config;
