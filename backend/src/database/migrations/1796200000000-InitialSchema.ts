import { MigrationInterface, QueryRunner } from 'typeorm';

const INITIAL_SCHEMA_TABLES = [
  'followed_servers',
  'comment_likes',
  'comments',
  'post_images',
  'post_likes',
  'posts',
  'server_owners',
  'server_stats',
  'mod_engine_versions',
  'modpacks',
  'modpack_mods',
  'mods',
  'mc_versions',
  'transactions',
  'products',
  'shops',
  'servers',
  'bans',
  'friendships',
  'message_attachments',
  'messages',
  'message_reactions',
  'user_customs',
  'cosmetic_banners',
  'user_banners',
  'user_logs',
  'user_roles',
  'users',
  'user_badges',
  'badges',
  'mods_mc_versions',
];

const INITIAL_SCHEMA_MARKER = 'galaux_initial_schema_marker';

export class InitialSchema1796200000000 implements MigrationInterface {
  name = 'InitialSchema1796200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const existingTables: Array<{ table_name: string }> =
      await queryRunner.query(
        `SELECT table_name
         FROM information_schema.tables
         WHERE table_schema = 'public'
           AND table_type = 'BASE TABLE'
           AND table_name = ANY($1)`,
        [INITIAL_SCHEMA_TABLES],
      );
    const existingTableNames = new Set(
      existingTables.map(({ table_name }) => table_name),
    );

    if (existingTableNames.size === INITIAL_SCHEMA_TABLES.length) {
      return;
    }

    if (existingTableNames.size > 0) {
      const missingTables = INITIAL_SCHEMA_TABLES.filter(
        (tableName) => !existingTableNames.has(tableName),
      );
      throw new Error(
        `Cannot apply initial schema migration to a partially populated database. Missing tables: ${missingTables.join(', ')}`,
      );
    }

    await queryRunner.query(
      `CREATE TABLE "public"."${INITIAL_SCHEMA_MARKER}" ("id" integer PRIMARY KEY)`,
    );
    await queryRunner.query(
      `CREATE TABLE "followed_servers" ("user_id" integer NOT NULL, "server_id" integer NOT NULL, "followed_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_bf0aca1a3912700796fa72b459c" PRIMARY KEY ("user_id", "server_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "followed_servers_server_id_idx" ON "followed_servers"  ("server_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "comment_likes" ("user_id" integer NOT NULL, "comment_id" integer NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_660059072f131c773be5f37c475" PRIMARY KEY ("user_id", "comment_id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."comments_status_enum" AS ENUM('PENDING', 'APPROVED', 'DECLINED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "comments" ("id" SERIAL NOT NULL, "post_id" integer NOT NULL, "content" text NOT NULL, "status" "public"."comments_status_enum" NOT NULL DEFAULT 'PENDING', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "author_id" integer, CONSTRAINT "PK_8bf68bc960f2b69e818bdb90dcb" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "comments_post_id_status_idx" ON "comments"  ("post_id", "status") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "comments_pkey" ON "comments"  ("id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "post_images" ("id" SERIAL NOT NULL, "image_url" character varying(255) NOT NULL, "order_index" integer DEFAULT 0, "post_id" integer, CONSTRAINT "PK_32fe67d8cdea0e7536320d7c454" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "post_likes" ("user_id" integer NOT NULL, "post_id" integer NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_8f64693922a9e8c4e2605850d0b" PRIMARY KEY ("user_id", "post_id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "posts" ("id" SERIAL NOT NULL, "server_id" integer NOT NULL, "title" character varying(255) NOT NULL, "content" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "author_id" integer, CONSTRAINT "PK_2829ac61eff60fcec60d7274b9e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "posts_server_id_created_at_idx" ON "posts"  ("server_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "server_owners" ("user_id" integer NOT NULL, "server_id" integer NOT NULL, "role" character varying(20) NOT NULL DEFAULT 'MODERATOR', "added_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_cba954fc09a68cfac0b92742ffc" PRIMARY KEY ("user_id", "server_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "server_owners_server_id_idx" ON "server_owners"  ("server_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "server_owners_pkey" ON "server_owners"  ("server_id", "user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "server_stats" ("id" SERIAL NOT NULL, "server_id" integer NOT NULL, "player_count" integer NOT NULL, "recorded_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_2a6f1040167d09ad6aed954a6b0" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "server_stats_server_id_recorded_at_idx" ON "server_stats"  ("server_id", "recorded_at") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "server_stats_pkey" ON "server_stats"  ("id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "mod_engine_versions" ("id" SERIAL NOT NULL, "engine_name" character varying(50) NOT NULL, "version" character varying(50) NOT NULL, "mc_version_id" integer NOT NULL, CONSTRAINT "PK_6df705f498d16ad6733139f870f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "mod_engine_versions_engine_name_version_mc_version_id_idx" ON "mod_engine_versions"  ("engine_name", "mc_version_id", "version") `,
    );
    await queryRunner.query(
      `CREATE TABLE "modpacks" ("id" SERIAL NOT NULL, "name" character varying(255) NOT NULL, "description" text, "icon_url" character varying(500), "mc_version" character varying(20) NOT NULL, "version" character varying(50) NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "creator_id" integer, CONSTRAINT "PK_fa9bc781cfa718ceaa539b7de42" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "modpack_mods" ("modpack_id" integer NOT NULL, "mod_id" integer NOT NULL, "mod_version" character varying(50) NOT NULL, "is_required" boolean NOT NULL DEFAULT true, "config_file_url" character varying(500), CONSTRAINT "PK_361868b45f44ef6e309851cc0ed" PRIMARY KEY ("modpack_id", "mod_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "modpack_mods_pkey" ON "modpack_mods"  ("mod_id", "modpack_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "mods" ("id" SERIAL NOT NULL, "name" character varying(255) NOT NULL, "slug" character varying(255), "description" text, "icon_url" character varying(500), "modrinth_id" character varying(50), "curseforge_id" bigint, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_7a5c933cbecae86aa909b0ea5d5" UNIQUE ("slug"), CONSTRAINT "PK_5e0ced6abe92940577832c70cd4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "mods_slug_key" ON "mods"  ("slug") `,
    );
    await queryRunner.query(
      `CREATE TABLE "mc_versions" ("id" SERIAL NOT NULL, "name" character varying(255) NOT NULL, "download_link" character varying(255), "release_version" character varying(50), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_270aec9224b1bd48b5add77955e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."transactions_status_enum" AS ENUM('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "transactions" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "product_id" integer NOT NULL, "amount" numeric(10,2) NOT NULL, "status" "public"."transactions_status_enum" NOT NULL DEFAULT 'PENDING', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "external_payment_id" character varying(255), CONSTRAINT "PK_a219afd8dd77ed80f5a862f1db9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "transactions_status_idx" ON "transactions"  ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "transactions_product_id_idx" ON "transactions"  ("product_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "transactions_user_id_created_at_idx" ON "transactions"  ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."products_status_enum" AS ENUM('IN_STOCK', 'OUT_OF_STOCK')`,
    );
    await queryRunner.query(
      `CREATE TABLE "products" ("id" SERIAL NOT NULL, "shop_id" integer NOT NULL, "name" character varying(255) NOT NULL, "price" numeric(10,2) NOT NULL, "status" "public"."products_status_enum" NOT NULL DEFAULT 'IN_STOCK', "description" text, "icon_url" character varying(255), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "products_shop_id_status_idx" ON "products"  ("shop_id", "status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "shops" ("id" SERIAL NOT NULL, "is_active" boolean NOT NULL DEFAULT true, "server_id" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "REL_3a23028a90a26556e389ca207b" UNIQUE ("server_id"), CONSTRAINT "PK_3c6aaa6607d287de99815e60b96" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "shops_pkey" ON "shops"  ("id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "servers" ("id" SERIAL NOT NULL, "name" character varying(255) NOT NULL, "ip" character varying(255) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'offline', "description" text, "is_whitelist" boolean NOT NULL DEFAULT false, "mc_version_id" integer NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "modpack_id" integer, CONSTRAINT "UQ_09f1ef0d3fccced7bf03eded048" UNIQUE ("ip"), CONSTRAINT "PK_c0947efd9f3db2dcc010164d20b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "servers_status_idx" ON "servers"  ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "servers_mc_version_id_idx" ON "servers"  ("mc_version_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "servers_is_whitelist_idx" ON "servers"  ("is_whitelist") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "servers_ip_key" ON "servers"  ("ip") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "servers_pkey" ON "servers"  ("id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "bans" ("id" SERIAL NOT NULL, "user_id" integer NOT NULL, "server_id" integer NOT NULL, "banned_by" integer NOT NULL, "cause" character varying(255), "ban_time_start" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "ban_time_end" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_a4d6f261bffa4615c62d756566a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "bans_banned_by_idx" ON "bans"  ("banned_by") `,
    );
    await queryRunner.query(
      `CREATE INDEX "bans_ban_time_end_idx" ON "bans"  ("ban_time_end") `,
    );
    await queryRunner.query(
      `CREATE INDEX "bans_user_id_server_id_ban_time_end_idx" ON "bans"  ("user_id", "server_id", "ban_time_end") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."friendships_status_enum" AS ENUM('PENDING', 'ACCEPTED', 'DECLINED', 'BLOCKED')`,
    );
    await queryRunner.query(
      `CREATE TABLE "friendships" ("id" SERIAL NOT NULL, "requester_id" integer NOT NULL, "addressee_id" integer NOT NULL, "status" "public"."friendships_status_enum" NOT NULL DEFAULT 'PENDING', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_08af97d0be72942681757f07bc8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "friendships_requester_id_status_idx" ON "friendships"  ("requester_id", "status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "friendships_addressee_id_status_idx" ON "friendships"  ("addressee_id", "status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "message_attachments" ("id" SERIAL NOT NULL, "file_url" character varying(255) NOT NULL, "file_type" character varying(50), "file_size" integer, "message_id" integer, CONSTRAINT "PK_e5085d973567c61e9306f10f95b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "message_attachments_pkey" ON "message_attachments"  ("id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "messages" ("id" SERIAL NOT NULL, "sender_id" integer NOT NULL, "receiver_id" integer NOT NULL, "content" text NOT NULL, "read_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_18325f38ae6de43878487eff986" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "messages_receiver_id_read_at_idx" ON "messages"  ("receiver_id", "read_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "messages_sender_id_receiver_id_created_at_idx" ON "messages"  ("sender_id", "receiver_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "messages_receiver_id_sender_id_created_at_idx" ON "messages"  ("receiver_id", "sender_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "message_reactions" ("message_id" integer NOT NULL, "user_id" integer NOT NULL, "reaction" character varying(20) NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_7aa2ff89b0f736fa785294739bb" PRIMARY KEY ("message_id", "user_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "message_reactions_pkey" ON "message_reactions"  ("message_id", "user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "user_customs" ("user_id" integer NOT NULL, "avatar_url" character varying(255), "skin_url" character varying(255), "bio" text, "active_banner_id" integer, CONSTRAINT "PK_2ce1167c65f28aab724179a10c8" PRIMARY KEY ("user_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "user_customs_pkey" ON "user_customs"  ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."cosmetic_banners_obtain_method_enum" AS ENUM('EVENT', 'ACHIEVEMENT', 'LAUNCHER_AGE', 'SHOP', 'OTHER')`,
    );
    await queryRunner.query(
      `CREATE TABLE "cosmetic_banners" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "image_url" character varying(255) NOT NULL, "is_animated" boolean NOT NULL DEFAULT false, "obtain_method" "public"."cosmetic_banners_obtain_method_enum" NOT NULL DEFAULT 'EVENT', "available_from" TIMESTAMP WITH TIME ZONE, "available_to" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_213d48d60f8f60a9ca1f626d18c" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_banners" ("user_id" integer NOT NULL, "banner_id" integer NOT NULL, "obtained_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_f5bd98b161a7833ed00a0861a2b" PRIMARY KEY ("user_id", "banner_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "user_banners_pkey" ON "user_banners"  ("banner_id", "user_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."user_logs_action_enum" AS ENUM('LOGIN', 'LOGOUT', 'REGISTER', 'PASSWORD_CHANGE', 'PROFILE_UPDATE', 'PURCHASE', 'PURCHASE_FAILED', 'REFUND', 'BALANCE_TOPUP', 'POST_CREATE', 'POST_DELETE', 'COMMENT_CREATE', 'COMMENT_DELETE', 'BAN', 'UNBAN', 'WARN', 'FRIEND_REQUEST', 'FRIEND_ACCEPT', 'SERVER_CREATE', 'SERVER_MOD_ADD')`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_logs" ("id" SERIAL NOT NULL, "user_id" integer, "action" "public"."user_logs_action_enum" NOT NULL, "details" jsonb, "ip_address" character varying(45), "user_agent" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_773dbba6ad8ad2cdecfef243953" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "user_logs_user_id_created_at_idx" ON "user_logs"  ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "user_logs_action_created_at_idx" ON "user_logs"  ("action", "created_at") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."roles" AS ENUM('ADMIN', 'PLAYER', 'MODERATOR', 'OPERATOR', 'SUPPORT', 'OWNER')`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_roles" ("user_id" integer NOT NULL, "role" "public"."roles" NOT NULL, CONSTRAINT "PK_09d115a69b6014d324d592f9c42" PRIMARY KEY ("user_id", "role"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "user_roles_role_idx" ON "user_roles"  ("role") `,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "username" character varying(50) NOT NULL, "display_name" character varying(255), "password_hash" character varying NOT NULL, "email" character varying(255) NOT NULL, "profile_info" text, "UUID" uuid, "balance" numeric(12,2), "telegram_link" character varying, "discord_link" character varying, "minecraft_UUID" uuid, "last_seen" TIMESTAMP, "is_banned" boolean, "is_online" boolean, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "UQ_6ca1a1604a671343e8b9d0e75d0" UNIQUE ("telegram_link"), CONSTRAINT "UQ_90d6b58494abd4877e141a5ebb3" UNIQUE ("discord_link"), CONSTRAINT "UQ_10c5ed3b874ec68e10a7e14c04c" UNIQUE ("minecraft_UUID"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "users_username_key" ON "users"  ("username") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "users_telegram_link_key" ON "users"  ("telegram_link") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "users_minecraft_UUID_key" ON "users"  ("minecraft_UUID") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "users_email_key" ON "users"  ("email") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "users_discord_link_key" ON "users"  ("discord_link") `,
    );
    await queryRunner.query(
      `CREATE INDEX "users_updated_at_idx" ON "users"  ("updated_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "users_last_seen_idx" ON "users"  ("last_seen") `,
    );
    await queryRunner.query(
      `CREATE INDEX "users_created_at_idx" ON "users"  ("created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "user_badges" ("user_id" integer NOT NULL, "badge_id" integer NOT NULL, "awarded_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_201b6e34825dc5bd06181320bde" PRIMARY KEY ("user_id", "badge_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "user_badges_pkey" ON "user_badges"  ("badge_id", "user_id") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."badges_category_enum" AS ENUM('EVENT', 'ACHIEVEMENT', 'LAUNCHER_AGE', 'SHOP', 'OTHER')`,
    );
    await queryRunner.query(
      `CREATE TABLE "badges" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "icon_url" character varying(255) NOT NULL, "description" text, "available_from" TIMESTAMP WITH TIME ZONE, "available_to" TIMESTAMP WITH TIME ZONE, "category" "public"."badges_category_enum", CONSTRAINT "PK_8a651318b8de577e8e217676466" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "mods_mc_versions" ("mc_version_id" integer NOT NULL, "mod_id" integer NOT NULL, CONSTRAINT "PK_3d81f93ab8c8fd6b05f166678be" PRIMARY KEY ("mc_version_id", "mod_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_75431aa07f6f751da4a590ac22" ON "mods_mc_versions"  ("mc_version_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c4203d22fc8d1e2e967f4b4bd3" ON "mods_mc_versions"  ("mod_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "followed_servers" ADD CONSTRAINT "FK_8672a43abaffd3e4183acff4ebc" FOREIGN KEY ("server_id") REFERENCES "servers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "followed_servers" ADD CONSTRAINT "FK_0d5d8a6efc1c021d9e2aeeb03fb" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "comment_likes" ADD CONSTRAINT "FK_2073bf518ef7017ec19319a65e5" FOREIGN KEY ("comment_id") REFERENCES "comments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "comment_likes" ADD CONSTRAINT "FK_bdba9a10c64ff58d36b09e3ac45" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "comments" ADD CONSTRAINT "FK_e6d38899c31997c45d128a8973b" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "comments" ADD CONSTRAINT "FK_259bf9825d9d198608d1b46b0b5" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "post_images" ADD CONSTRAINT "FK_cbea080987be6204e913a691aea" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "post_likes" ADD CONSTRAINT "FK_b40d37469c501092203d285af80" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "post_likes" ADD CONSTRAINT "FK_9b9a7fc5eeff133cf71b8e06a7b" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ADD CONSTRAINT "FK_312c63be865c81b922e39c2475e" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" ADD CONSTRAINT "FK_9c307834d66faff11927fbfc0b3" FOREIGN KEY ("server_id") REFERENCES "servers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "server_owners" ADD CONSTRAINT "FK_f252ae5209399b80800f690defd" FOREIGN KEY ("server_id") REFERENCES "servers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "server_owners" ADD CONSTRAINT "FK_4e5ac495376ea94e3b64941a0af" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "server_stats" ADD CONSTRAINT "FK_3b2ec3c0b64eb547a85fe1c6207" FOREIGN KEY ("server_id") REFERENCES "servers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "mod_engine_versions" ADD CONSTRAINT "FK_575a07c4156a6c421f077cf0a74" FOREIGN KEY ("mc_version_id") REFERENCES "mc_versions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "modpacks" ADD CONSTRAINT "FK_6dad4e7c70f04db1c1bef94ea3d" FOREIGN KEY ("creator_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "modpack_mods" ADD CONSTRAINT "FK_80e3faf743ffc88e6e670f34bf4" FOREIGN KEY ("mod_id") REFERENCES "mods"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "modpack_mods" ADD CONSTRAINT "FK_fa976eb055d04b13c30b99af985" FOREIGN KEY ("modpack_id") REFERENCES "modpacks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "FK_8d5b2e87f2129081ebacc894f8f" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "FK_e9acc6efa76de013e8c1553ed2b" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ADD CONSTRAINT "FK_9e952e93f369f16e27dd786c33f" FOREIGN KEY ("shop_id") REFERENCES "shops"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "shops" ADD CONSTRAINT "FK_3a23028a90a26556e389ca207b2" FOREIGN KEY ("server_id") REFERENCES "servers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "servers" ADD CONSTRAINT "FK_7be780c4c54a9327576f5875c86" FOREIGN KEY ("mc_version_id") REFERENCES "mc_versions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "servers" ADD CONSTRAINT "FK_f135f38c8e30fc7ac37db638da4" FOREIGN KEY ("modpack_id") REFERENCES "modpacks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bans" ADD CONSTRAINT "FK_5999e8e449f80a236ff72023559" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bans" ADD CONSTRAINT "FK_a136648f9c21563d0b13d5eddb8" FOREIGN KEY ("server_id") REFERENCES "servers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bans" ADD CONSTRAINT "FK_050e59c71fa0c8a7217d57c27f6" FOREIGN KEY ("banned_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "friendships" ADD CONSTRAINT "FK_4cf3c68ed4a5a9fde8d4c2b7319" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "friendships" ADD CONSTRAINT "FK_01b0760fd2402d21f12c6dc5f89" FOREIGN KEY ("addressee_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "message_attachments" ADD CONSTRAINT "FK_bf65c3db8657cef6197b68b8c88" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "messages" ADD CONSTRAINT "FK_22133395bd13b970ccd0c34ab22" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "messages" ADD CONSTRAINT "FK_b561864743d235f44e70addc1f5" FOREIGN KEY ("receiver_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "message_reactions" ADD CONSTRAINT "FK_ce61e365d81a9dfc15cd36513b0" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "message_reactions" ADD CONSTRAINT "FK_b6d3eda2f99b64016d6a4cf112f" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_customs" ADD CONSTRAINT "FK_529d7e9a5caae8263eeb122b072" FOREIGN KEY ("active_banner_id") REFERENCES "cosmetic_banners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_customs" ADD CONSTRAINT "FK_2ce1167c65f28aab724179a10c8" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_banners" ADD CONSTRAINT "FK_8e40d5e32915b840716f4146801" FOREIGN KEY ("banner_id") REFERENCES "cosmetic_banners"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_banners" ADD CONSTRAINT "FK_c39d99ef54b447b72bc36ab28de" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_logs" ADD CONSTRAINT "FK_6bea02878a5067f778dc5a62cb9" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_roles" ADD CONSTRAINT "FK_87b8888186ca9769c960e926870" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_badges" ADD CONSTRAINT "FK_715b81e610ab276ff6603cfc8e8" FOREIGN KEY ("badge_id") REFERENCES "badges"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_badges" ADD CONSTRAINT "FK_f1221d9b1aaa64b1f3c98ed46d3" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "mods_mc_versions" ADD CONSTRAINT "FK_75431aa07f6f751da4a590ac226" FOREIGN KEY ("mc_version_id") REFERENCES "mc_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "mods_mc_versions" ADD CONSTRAINT "FK_c4203d22fc8d1e2e967f4b4bd32" FOREIGN KEY ("mod_id") REFERENCES "mods"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const [marker] = await queryRunner.query(
      `SELECT to_regclass('"public"."${INITIAL_SCHEMA_MARKER}"') IS NOT NULL AS "exists"`,
    );
    if (!marker?.exists) {
      return;
    }
    await queryRunner.query(
      `ALTER TABLE "mods_mc_versions" DROP CONSTRAINT "FK_c4203d22fc8d1e2e967f4b4bd32"`,
    );
    await queryRunner.query(
      `ALTER TABLE "mods_mc_versions" DROP CONSTRAINT "FK_75431aa07f6f751da4a590ac226"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_badges" DROP CONSTRAINT "FK_f1221d9b1aaa64b1f3c98ed46d3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_badges" DROP CONSTRAINT "FK_715b81e610ab276ff6603cfc8e8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_logs" DROP CONSTRAINT "FK_6bea02878a5067f778dc5a62cb9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_banners" DROP CONSTRAINT "FK_c39d99ef54b447b72bc36ab28de"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_banners" DROP CONSTRAINT "FK_8e40d5e32915b840716f4146801"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_customs" DROP CONSTRAINT "FK_2ce1167c65f28aab724179a10c8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_customs" DROP CONSTRAINT "FK_529d7e9a5caae8263eeb122b072"`,
    );
    await queryRunner.query(
      `ALTER TABLE "message_reactions" DROP CONSTRAINT "FK_b6d3eda2f99b64016d6a4cf112f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "message_reactions" DROP CONSTRAINT "FK_ce61e365d81a9dfc15cd36513b0"`,
    );
    await queryRunner.query(
      `ALTER TABLE "messages" DROP CONSTRAINT "FK_b561864743d235f44e70addc1f5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "messages" DROP CONSTRAINT "FK_22133395bd13b970ccd0c34ab22"`,
    );
    await queryRunner.query(
      `ALTER TABLE "message_attachments" DROP CONSTRAINT "FK_bf65c3db8657cef6197b68b8c88"`,
    );
    await queryRunner.query(
      `ALTER TABLE "friendships" DROP CONSTRAINT "FK_01b0760fd2402d21f12c6dc5f89"`,
    );
    await queryRunner.query(
      `ALTER TABLE "friendships" DROP CONSTRAINT "FK_4cf3c68ed4a5a9fde8d4c2b7319"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bans" DROP CONSTRAINT "FK_050e59c71fa0c8a7217d57c27f6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bans" DROP CONSTRAINT "FK_a136648f9c21563d0b13d5eddb8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bans" DROP CONSTRAINT "FK_5999e8e449f80a236ff72023559"`,
    );
    await queryRunner.query(
      `ALTER TABLE "servers" DROP CONSTRAINT "FK_f135f38c8e30fc7ac37db638da4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "servers" DROP CONSTRAINT "FK_7be780c4c54a9327576f5875c86"`,
    );
    await queryRunner.query(
      `ALTER TABLE "shops" DROP CONSTRAINT "FK_3a23028a90a26556e389ca207b2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" DROP CONSTRAINT "FK_9e952e93f369f16e27dd786c33f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "FK_e9acc6efa76de013e8c1553ed2b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "FK_8d5b2e87f2129081ebacc894f8f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "modpack_mods" DROP CONSTRAINT "FK_fa976eb055d04b13c30b99af985"`,
    );
    await queryRunner.query(
      `ALTER TABLE "modpack_mods" DROP CONSTRAINT "FK_80e3faf743ffc88e6e670f34bf4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "modpacks" DROP CONSTRAINT "FK_6dad4e7c70f04db1c1bef94ea3d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "mod_engine_versions" DROP CONSTRAINT "FK_575a07c4156a6c421f077cf0a74"`,
    );
    await queryRunner.query(
      `ALTER TABLE "server_stats" DROP CONSTRAINT "FK_3b2ec3c0b64eb547a85fe1c6207"`,
    );
    await queryRunner.query(
      `ALTER TABLE "server_owners" DROP CONSTRAINT "FK_4e5ac495376ea94e3b64941a0af"`,
    );
    await queryRunner.query(
      `ALTER TABLE "server_owners" DROP CONSTRAINT "FK_f252ae5209399b80800f690defd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" DROP CONSTRAINT "FK_9c307834d66faff11927fbfc0b3"`,
    );
    await queryRunner.query(
      `ALTER TABLE "posts" DROP CONSTRAINT "FK_312c63be865c81b922e39c2475e"`,
    );
    await queryRunner.query(
      `ALTER TABLE "post_likes" DROP CONSTRAINT "FK_9b9a7fc5eeff133cf71b8e06a7b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "post_likes" DROP CONSTRAINT "FK_b40d37469c501092203d285af80"`,
    );
    await queryRunner.query(
      `ALTER TABLE "post_images" DROP CONSTRAINT "FK_cbea080987be6204e913a691aea"`,
    );
    await queryRunner.query(
      `ALTER TABLE "comments" DROP CONSTRAINT "FK_259bf9825d9d198608d1b46b0b5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "comments" DROP CONSTRAINT "FK_e6d38899c31997c45d128a8973b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "comment_likes" DROP CONSTRAINT "FK_bdba9a10c64ff58d36b09e3ac45"`,
    );
    await queryRunner.query(
      `ALTER TABLE "comment_likes" DROP CONSTRAINT "FK_2073bf518ef7017ec19319a65e5"`,
    );
    await queryRunner.query(
      `ALTER TABLE "followed_servers" DROP CONSTRAINT "FK_0d5d8a6efc1c021d9e2aeeb03fb"`,
    );
    await queryRunner.query(
      `ALTER TABLE "followed_servers" DROP CONSTRAINT "FK_8672a43abaffd3e4183acff4ebc"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c4203d22fc8d1e2e967f4b4bd3"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_75431aa07f6f751da4a590ac22"`,
    );
    await queryRunner.query(`DROP TABLE "mods_mc_versions"`);
    await queryRunner.query(`DROP TABLE "badges"`);
    await queryRunner.query(`DROP TYPE "public"."badges_category_enum"`);
    await queryRunner.query(`DROP INDEX "public"."user_badges_pkey"`);
    await queryRunner.query(`DROP TABLE "user_badges"`);
    await queryRunner.query(`DROP INDEX "public"."users_created_at_idx"`);
    await queryRunner.query(`DROP INDEX "public"."users_last_seen_idx"`);
    await queryRunner.query(`DROP INDEX "public"."users_updated_at_idx"`);
    await queryRunner.query(`DROP INDEX "public"."users_discord_link_key"`);
    await queryRunner.query(`DROP INDEX "public"."users_email_key"`);
    await queryRunner.query(`DROP INDEX "public"."users_minecraft_UUID_key"`);
    await queryRunner.query(`DROP INDEX "public"."users_telegram_link_key"`);
    await queryRunner.query(`DROP INDEX "public"."users_username_key"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."roles"`);
    await queryRunner.query(
      `DROP INDEX "public"."user_logs_action_created_at_idx"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."user_logs_user_id_created_at_idx"`,
    );
    await queryRunner.query(`DROP TABLE "user_logs"`);
    await queryRunner.query(`DROP TYPE "public"."user_logs_action_enum"`);
    await queryRunner.query(`DROP INDEX "public"."user_banners_pkey"`);
    await queryRunner.query(`DROP TABLE "user_banners"`);
    await queryRunner.query(`DROP TABLE "cosmetic_banners"`);
    await queryRunner.query(
      `DROP TYPE "public"."cosmetic_banners_obtain_method_enum"`,
    );
    await queryRunner.query(`DROP INDEX "public"."user_customs_pkey"`);
    await queryRunner.query(`DROP TABLE "user_customs"`);
    await queryRunner.query(`DROP INDEX "public"."message_reactions_pkey"`);
    await queryRunner.query(`DROP TABLE "message_reactions"`);
    await queryRunner.query(
      `DROP INDEX "public"."messages_receiver_id_sender_id_created_at_idx"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."messages_sender_id_receiver_id_created_at_idx"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."messages_receiver_id_read_at_idx"`,
    );
    await queryRunner.query(`DROP TABLE "messages"`);
    await queryRunner.query(`DROP INDEX "public"."message_attachments_pkey"`);
    await queryRunner.query(`DROP TABLE "message_attachments"`);
    await queryRunner.query(
      `DROP INDEX "public"."friendships_addressee_id_status_idx"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."friendships_requester_id_status_idx"`,
    );
    await queryRunner.query(`DROP TABLE "friendships"`);
    await queryRunner.query(`DROP TYPE "public"."friendships_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."bans_user_id_server_id_ban_time_end_idx"`,
    );
    await queryRunner.query(`DROP INDEX "public"."bans_ban_time_end_idx"`);
    await queryRunner.query(`DROP INDEX "public"."bans_banned_by_idx"`);
    await queryRunner.query(`DROP TABLE "bans"`);
    await queryRunner.query(`DROP INDEX "public"."servers_pkey"`);
    await queryRunner.query(`DROP INDEX "public"."servers_ip_key"`);
    await queryRunner.query(`DROP INDEX "public"."servers_is_whitelist_idx"`);
    await queryRunner.query(`DROP INDEX "public"."servers_mc_version_id_idx"`);
    await queryRunner.query(`DROP INDEX "public"."servers_status_idx"`);
    await queryRunner.query(`DROP TABLE "servers"`);
    await queryRunner.query(`DROP INDEX "public"."shops_pkey"`);
    await queryRunner.query(`DROP TABLE "shops"`);
    await queryRunner.query(
      `DROP INDEX "public"."products_shop_id_status_idx"`,
    );
    await queryRunner.query(`DROP TABLE "products"`);
    await queryRunner.query(`DROP TYPE "public"."products_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."transactions_user_id_created_at_idx"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."transactions_product_id_idx"`,
    );
    await queryRunner.query(`DROP INDEX "public"."transactions_status_idx"`);
    await queryRunner.query(`DROP TABLE "transactions"`);
    await queryRunner.query(`DROP TYPE "public"."transactions_status_enum"`);
    await queryRunner.query(`DROP TABLE "mc_versions"`);
    await queryRunner.query(`DROP INDEX "public"."mods_slug_key"`);
    await queryRunner.query(`DROP TABLE "mods"`);
    await queryRunner.query(`DROP INDEX "public"."modpack_mods_pkey"`);
    await queryRunner.query(`DROP TABLE "modpack_mods"`);
    await queryRunner.query(`DROP TABLE "modpacks"`);
    await queryRunner.query(
      `DROP INDEX "public"."mod_engine_versions_engine_name_version_mc_version_id_idx"`,
    );
    await queryRunner.query(`DROP TABLE "mod_engine_versions"`);
    await queryRunner.query(`DROP INDEX "public"."server_stats_pkey"`);
    await queryRunner.query(
      `DROP INDEX "public"."server_stats_server_id_recorded_at_idx"`,
    );
    await queryRunner.query(`DROP TABLE "server_stats"`);
    await queryRunner.query(`DROP INDEX "public"."server_owners_pkey"`);
    await queryRunner.query(
      `DROP INDEX "public"."server_owners_server_id_idx"`,
    );
    await queryRunner.query(`DROP TABLE "server_owners"`);
    await queryRunner.query(
      `DROP INDEX "public"."posts_server_id_created_at_idx"`,
    );
    await queryRunner.query(`DROP TABLE "posts"`);
    await queryRunner.query(`DROP TABLE "post_likes"`);
    await queryRunner.query(`DROP TABLE "post_images"`);
    await queryRunner.query(`DROP INDEX "public"."comments_pkey"`);
    await queryRunner.query(
      `DROP INDEX "public"."comments_post_id_status_idx"`,
    );
    await queryRunner.query(`DROP TABLE "comments"`);
    await queryRunner.query(`DROP TYPE "public"."comments_status_enum"`);
    await queryRunner.query(`DROP TABLE "comment_likes"`);
    await queryRunner.query(
      `DROP INDEX "public"."followed_servers_server_id_idx"`,
    );
    await queryRunner.query(`DROP TABLE "followed_servers"`);
    await queryRunner.query(`DROP TABLE "public"."${INITIAL_SCHEMA_MARKER}"`);
  }
}
