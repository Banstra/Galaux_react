import { randomBytes } from 'crypto';
import * as argon2 from 'argon2';
import { DataSource, QueryRunner } from 'typeorm';
import { createDatabaseOptions } from './database.options';

type QueryValue = string | number | boolean | null;
type IdRow = { id: number | string };

const dataSource = new DataSource({
  ...createDatabaseOptions(),
  logging: false,
});
const DEFAULT_ADMIN_USERNAME = 'demo_admin';
const DEFAULT_ADMIN_EMAIL = 'demo-admin@example.test';
const DEMO_PASSWORD_LENGTH = 32;

async function findId(
  queryRunner: QueryRunner,
  query: string,
  parameters: QueryValue[],
): Promise<number | null> {
  const rows = (await queryRunner.query(query, parameters)) as IdRow[];
  return rows[0] ? Number(rows[0].id) : null;
}

async function ensureId(
  queryRunner: QueryRunner,
  selectQuery: string,
  selectParameters: QueryValue[],
  insertQuery: string,
  insertParameters: QueryValue[],
): Promise<number> {
  const existingId = await findId(queryRunner, selectQuery, selectParameters);
  if (existingId !== null) {
    return existingId;
  }

  const rows = (await queryRunner.query(
    insertQuery,
    insertParameters,
  )) as IdRow[];
  const insertedId = rows[0] ? Number(rows[0].id) : Number.NaN;
  if (!Number.isSafeInteger(insertedId)) {
    throw new Error('Seed insert did not return a valid row id');
  }
  return insertedId;
}

async function ensureAdminUser(
  queryRunner: QueryRunner,
  username: string,
  email: string,
  password: string,
): Promise<number> {
  const existingUsers = (await queryRunner.query(
    'SELECT id, email FROM users WHERE username = $1',
    [username],
  )) as Array<{ id: number | string; email: string }>;

  if (existingUsers[0]) {
    if (existingUsers[0].email.toLowerCase() !== email.toLowerCase()) {
      throw new Error(
        `Seed admin username "${username}" already exists with another email`,
      );
    }

    const roles = (await queryRunner.query(
      `SELECT 1 FROM user_roles WHERE user_id = $1 AND role = 'ADMIN'`,
      [existingUsers[0].id],
    )) as unknown[];
    if (roles.length === 0) {
      throw new Error(
        `Seed admin username "${username}" already exists without the ADMIN role`,
      );
    }
    return Number(existingUsers[0].id);
  }

  const existingEmails = (await queryRunner.query(
    'SELECT id FROM users WHERE lower(email) = lower($1)',
    [email],
  )) as IdRow[];
  if (existingEmails.length > 0) {
    throw new Error(
      `Seed admin email "${email}" is already used by another account`,
    );
  }

  const passwordHash = await argon2.hash(password);
  const rows = (await queryRunner.query(
    `INSERT INTO users (username, display_name, password_hash, email, profile_info, balance, is_banned, is_online)
     VALUES ($1, 'Demo Administrator', $2, $3, 'Local account for testing the admin panel.', 0, false, false)
     RETURNING id`,
    [username, passwordHash, email],
  )) as IdRow[];
  const adminId = rows[0] ? Number(rows[0].id) : Number.NaN;
  if (!Number.isSafeInteger(adminId)) {
    throw new Error('Failed to create the seed admin account');
  }

  await queryRunner.query(
    `INSERT INTO user_roles (user_id, role) VALUES ($1, 'ADMIN')
     ON CONFLICT DO NOTHING`,
    [adminId],
  );
  return adminId;
}

async function ensureDemoUser(
  queryRunner: QueryRunner,
  username: string,
  displayName: string,
  email: string,
  profileInfo: string,
  isBanned: boolean,
): Promise<number> {
  const existingUsers = (await queryRunner.query(
    'SELECT id, email FROM users WHERE username = $1',
    [username],
  )) as Array<{ id: number | string; email: string }>;

  if (existingUsers[0]) {
    if (existingUsers[0].email.toLowerCase() !== email.toLowerCase()) {
      throw new Error(
        `Seed username "${username}" already exists with another email`,
      );
    }
    return Number(existingUsers[0].id);
  }

  const existingEmails = (await queryRunner.query(
    'SELECT id FROM users WHERE lower(email) = lower($1)',
    [email],
  )) as IdRow[];
  if (existingEmails.length > 0) {
    throw new Error(`Seed email "${email}" is already used by another account`);
  }

  const passwordHash = await argon2.hash(
    randomBytes(DEMO_PASSWORD_LENGTH).toString('hex'),
  );
  const rows = (await queryRunner.query(
    `INSERT INTO users (username, display_name, password_hash, email, profile_info, balance, is_banned, is_online)
     VALUES ($1, $2, $3, $4, $5, 0, $6, false)
     RETURNING id`,
    [username, displayName, passwordHash, email, profileInfo, isBanned],
  )) as IdRow[];
  const userId = rows[0] ? Number(rows[0].id) : Number.NaN;
  if (!Number.isSafeInteger(userId)) {
    throw new Error(`Failed to create demo user "${username}"`);
  }

  await queryRunner.query(
    `INSERT INTO user_roles (user_id, role) VALUES ($1, 'PLAYER')
     ON CONFLICT DO NOTHING`,
    [userId],
  );
  return userId;
}

async function ensureAvatar(
  queryRunner: QueryRunner,
  userId: number,
  seed: string,
  bio: string,
): Promise<void> {
  await queryRunner.query(
    `INSERT INTO user_customs (user_id, avatar_url, bio)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO NOTHING`,
    [
      userId,
      `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(seed)}`,
      bio,
    ],
  );
}

async function seedDemoData(): Promise<void> {
  if (process.env.NODE_ENV?.toLowerCase() === 'production') {
    throw new Error('Development seed is disabled when NODE_ENV=production');
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 12) {
    throw new Error(
      'Set SEED_ADMIN_PASSWORD in backend/.env to a password of at least 12 characters',
    );
  }

  const adminUsername =
    process.env.SEED_ADMIN_USERNAME?.trim() || DEFAULT_ADMIN_USERNAME;
  const adminEmail =
    process.env.SEED_ADMIN_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL;
  if (adminUsername.length > 50 || adminEmail.length > 255) {
    throw new Error('Seed admin username or email exceeds the database limit');
  }

  dataSource.setOptions({ logging: false });
  await dataSource.initialize();
  const queryRunner = dataSource.createQueryRunner();

  try {
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const adminId = await ensureAdminUser(
      queryRunner,
      adminUsername,
      adminEmail,
      adminPassword,
    );
    const ownerId = await ensureDemoUser(
      queryRunner,
      'demo_owner',
      'Demo Server Owner',
      'demo-owner@example.test',
      'Owner of the Galaux demo Minecraft server.',
      false,
    );
    const moderatorId = await ensureDemoUser(
      queryRunner,
      'demo_moderator',
      'Demo Moderator',
      'demo-moderator@example.test',
      'Moderator of the Galaux demo Minecraft server.',
      false,
    );
    const playerId = await ensureDemoUser(
      queryRunner,
      'demo_player',
      'Demo Player',
      'demo-player@example.test',
      'A regular player for testing posts and purchases.',
      false,
    );
    const bannedUserId = await ensureDemoUser(
      queryRunner,
      'demo_banned',
      'Demo Banned Player',
      'demo-banned@example.test',
      'A demo account with an active server ban.',
      true,
    );

    for (const [userId, seed, bio] of [
      [adminId, adminUsername, 'Galaux administrator'],
      [ownerId, 'DemoOwner', 'Server owner'],
      [moderatorId, 'DemoModerator', 'Server moderator'],
      [playerId, 'DemoPlayer', 'Regular player'],
      [bannedUserId, 'DemoBanned', 'Banned player'],
    ] as const) {
      await ensureAvatar(queryRunner, userId, seed, bio);
    }

    const versions = new Map<string, number>();
    for (const version of [
      { release: '1.21.1', name: 'Minecraft 1.21.1' },
      { release: '1.20.1', name: 'Minecraft 1.20.1' },
      { release: '1.19.4', name: 'Minecraft 1.19.4' },
    ]) {
      const versionId = await ensureId(
        queryRunner,
        'SELECT id FROM mc_versions WHERE name = $1',
        [version.name],
        `INSERT INTO mc_versions (name, release_version)
         VALUES ($1, $2) RETURNING id`,
        [version.name, version.release],
      );
      versions.set(version.release, versionId);
    }
    const version121 = versions.get('1.21.1');
    const version120 = versions.get('1.20.1');
    if (version121 === undefined || version120 === undefined) {
      throw new Error('Failed to resolve demo Minecraft versions');
    }

    const mods = new Map<string, number>();
    for (const mod of [
      {
        slug: 'galaux-sodium',
        name: 'Sodium',
        description: 'Demo performance optimization mod.',
      },
      {
        slug: 'galaux-fabric-api',
        name: 'Fabric API',
        description: 'Demo library used by Fabric mods.',
      },
      {
        slug: 'galaux-jei',
        name: 'Just Enough Items',
        description: 'Demo item recipe browser mod.',
      },
    ]) {
      const modId = await ensureId(
        queryRunner,
        'SELECT id FROM mods WHERE slug = $1',
        [mod.slug],
        `INSERT INTO mods (name, slug, description, icon_url)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [
          mod.name,
          mod.slug,
          mod.description,
          `https://api.dicebear.com/9.x/shapes/svg?seed=${encodeURIComponent(mod.name)}`,
        ],
      );
      mods.set(mod.slug, modId);
      await queryRunner.query(
        `INSERT INTO mods_mc_versions (mc_version_id, mod_id)
         VALUES ($1, $2), ($3, $2)
         ON CONFLICT DO NOTHING`,
        [version121, modId, version120],
      );
    }

    const modpackId = await ensureId(
      queryRunner,
      'SELECT id FROM modpacks WHERE name = $1',
      ['Galaux Starter Pack'],
      `INSERT INTO modpacks (name, description, icon_url, mc_version, version, creator_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [
        'Galaux Starter Pack',
        'A small demo pack with performance, library, and recipe mods.',
        'https://api.dicebear.com/9.x/shapes/svg?seed=GalauxStarterPack',
        '1.21.1',
        '1.0.0',
        ownerId,
      ],
    );

    for (const [slug, modVersion, isRequired] of [
      ['galaux-sodium', '0.6.1', true],
      ['galaux-fabric-api', '0.110.0', true],
      ['galaux-jei', '19.0.0', false],
    ] as const) {
      await queryRunner.query(
        `INSERT INTO modpack_mods (modpack_id, mod_id, mod_version, is_required)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (modpack_id, mod_id) DO NOTHING`,
        [modpackId, mods.get(slug), modVersion, isRequired],
      );
    }

    const survivalServerId = await ensureId(
      queryRunner,
      'SELECT id FROM servers WHERE ip = $1',
      ['play.galaux.test:25565'],
      `INSERT INTO servers (name, ip, status, description, is_whitelist, mc_version_id, modpack_id)
       VALUES ($1, $2, 'online', $3, false, $4, $5) RETURNING id`,
      [
        'Galaux Survival',
        'play.galaux.test:25565',
        'A demo survival server with a shop and modpack.',
        version121,
        modpackId,
      ],
    );
    const creativeServerId = await ensureId(
      queryRunner,
      'SELECT id FROM servers WHERE ip = $1',
      ['creative.galaux.test:25565'],
      `INSERT INTO servers (name, ip, status, description, is_whitelist, mc_version_id)
       VALUES ($1, $2, 'offline', $3, true, $4) RETURNING id`,
      [
        'Galaux Creative',
        'creative.galaux.test:25565',
        'A second demo server without a shop.',
        version120,
      ],
    );

    await queryRunner.query(
      `INSERT INTO server_owners (user_id, server_id, role)
       VALUES ($1, $2, 'OWNER'), ($3, $2, 'MODERATOR'), ($4, $5, 'OWNER')
       ON CONFLICT (user_id, server_id) DO NOTHING`,
      [ownerId, survivalServerId, moderatorId, moderatorId, creativeServerId],
    );
    await queryRunner.query(
      `INSERT INTO server_stats (server_id, player_count)
       SELECT $1, 18
       WHERE NOT EXISTS (
         SELECT 1 FROM server_stats WHERE server_id = $1 AND player_count = 18
       )`,
      [survivalServerId],
    );
    await queryRunner.query(
      `INSERT INTO server_stats (server_id, player_count)
       SELECT $1, 0
       WHERE NOT EXISTS (
         SELECT 1 FROM server_stats WHERE server_id = $1 AND player_count = 0
       )`,
      [creativeServerId],
    );

    const shopId = await ensureId(
      queryRunner,
      'SELECT id FROM shops WHERE server_id = $1',
      [survivalServerId],
      `INSERT INTO shops (server_id, is_active) VALUES ($1, true) RETURNING id`,
      [survivalServerId],
    );
    const vipProductId = await ensureId(
      queryRunner,
      'SELECT id FROM products WHERE shop_id = $1 AND name = $2',
      [shopId, 'VIP Rank - 30 Days'],
      `INSERT INTO products (shop_id, name, price, status, description, icon_url)
       VALUES ($1, $2, 9.99, 'IN_STOCK', $3, $4) RETURNING id`,
      [
        shopId,
        'VIP Rank - 30 Days',
        'A demo subscription product for the survival server.',
        'https://api.dicebear.com/9.x/shapes/svg?seed=VIP',
      ],
    );
    const gemsProductId = await ensureId(
      queryRunner,
      'SELECT id FROM products WHERE shop_id = $1 AND name = $2',
      [shopId, 'Gem Pack'],
      `INSERT INTO products (shop_id, name, price, status, description, icon_url)
       VALUES ($1, $2, 4.5, 'OUT_OF_STOCK', $3, $4) RETURNING id`,
      [
        shopId,
        'Gem Pack',
        'A demo product that is currently unavailable.',
        'https://api.dicebear.com/9.x/shapes/svg?seed=Gems',
      ],
    );

    const survivalPostId = await ensureId(
      queryRunner,
      'SELECT id FROM posts WHERE server_id = $1 AND title = $2',
      [survivalServerId, 'Welcome to Galaux Survival'],
      `INSERT INTO posts (server_id, title, content, author_id)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [
        survivalServerId,
        'Welcome to Galaux Survival',
        'Explore the world, build with friends, and check out the server shop. This post is seeded for admin-panel testing.',
        ownerId,
      ],
    );
    const updatePostId = await ensureId(
      queryRunner,
      'SELECT id FROM posts WHERE server_id = $1 AND title = $2',
      [survivalServerId, 'Weekend building event'],
      `INSERT INTO posts (server_id, title, content, author_id)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [
        survivalServerId,
        'Weekend building event',
        'The community build event starts this weekend. Share your ideas in the comments.',
        playerId,
      ],
    );
    await queryRunner.query(
      `INSERT INTO post_images (image_url, order_index, post_id)
       SELECT $1::varchar, 0, $2
       WHERE NOT EXISTS (
         SELECT 1 FROM post_images WHERE post_id = $2 AND image_url = $1::varchar
       )`,
      [
        'https://images.unsplash.com/photo-1607513746994-51f730a44832?auto=format&fit=crop&w=1200&q=80',
        survivalPostId,
      ],
    );
    await queryRunner.query(
      `INSERT INTO post_likes (user_id, post_id)
       VALUES ($1, $2), ($3, $2)
       ON CONFLICT (user_id, post_id) DO NOTHING`,
      [playerId, survivalPostId, moderatorId],
    );
    await queryRunner.query(
      `INSERT INTO comments (post_id, content, status, author_id)
       SELECT $1, $2, $3, $4
       WHERE NOT EXISTS (
         SELECT 1 FROM comments WHERE post_id = $1 AND author_id = $4 AND content = $2
       )`,
      [survivalPostId, 'Looking forward to playing!', 'APPROVED', playerId],
    );
    await queryRunner.query(
      `INSERT INTO comments (post_id, content, status, author_id)
       SELECT $1, $2, $3, $4
       WHERE NOT EXISTS (
         SELECT 1 FROM comments WHERE post_id = $1 AND author_id = $4 AND content = $2
       )`,
      [
        updatePostId,
        'Can we get more details about the event?',
        'PENDING',
        moderatorId,
      ],
    );

    await queryRunner.query(
      `INSERT INTO transactions (user_id, product_id, amount, status, external_payment_id)
       SELECT $1, $2, 9.99, 'SUCCESS', 'demo-payment-success-001'
       WHERE NOT EXISTS (
         SELECT 1 FROM transactions WHERE external_payment_id = 'demo-payment-success-001'
       )`,
      [playerId, vipProductId],
    );
    await queryRunner.query(
      `INSERT INTO transactions (user_id, product_id, amount, status, external_payment_id)
       SELECT $1, $2, 4.5, 'PENDING', 'demo-payment-pending-001'
       WHERE NOT EXISTS (
         SELECT 1 FROM transactions WHERE external_payment_id = 'demo-payment-pending-001'
       )`,
      [ownerId, gemsProductId],
    );

    await queryRunner.query(
      `INSERT INTO bans (user_id, server_id, banned_by, cause, ban_time_start)
       SELECT $1, $2, $3, 'Demo ban for admin-panel testing', now() - interval '1 day'
       WHERE NOT EXISTS (
         SELECT 1 FROM bans
         WHERE user_id = $1 AND server_id = $2 AND cause = 'Demo ban for admin-panel testing'
       )`,
      [bannedUserId, survivalServerId, adminId],
    );

    await queryRunner.commitTransaction();
  } catch (error) {
    if (queryRunner.isTransactionActive) {
      await queryRunner.rollbackTransaction();
    }
    throw error;
  } finally {
    await queryRunner.release();
    await dataSource.destroy();
  }

  console.log(
    `Development demo data is ready. Admin username: ${adminUsername}. Use the password from SEED_ADMIN_PASSWORD.`,
  );
}

void seedDemoData().catch((error: unknown) => {
  console.error('Development seed failed:', error);
  process.exitCode = 1;
});
