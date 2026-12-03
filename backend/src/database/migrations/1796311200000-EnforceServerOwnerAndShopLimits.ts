import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnforceServerOwnerAndShopLimits1796311200000 implements MigrationInterface {
  name = 'EnforceServerOwnerAndShopLimits1796311200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM "public"."shops"
          WHERE "server_id" IS NULL
        ) THEN
          RAISE EXCEPTION
            'Cannot enforce one shop per server while a shop has no server';
        END IF;

        IF EXISTS (
          SELECT "server_id"
          FROM "public"."server_owners"
          WHERE "role" = 'OWNER'
          GROUP BY "server_id"
          HAVING COUNT(*) > 1
        ) THEN
          RAISE EXCEPTION
            'Cannot enforce one server owner while a server has multiple owners';
        END IF;

      END;
      $$
    `);
    await queryRunner.query(`
      ALTER TABLE "public"."shops"
      ALTER COLUMN "server_id" SET NOT NULL
    `);
    await queryRunner.query(`
      CREATE TABLE "public"."server_shop_merge_backup_1796311200000" (
        "shop_id" integer PRIMARY KEY,
        "server_id" integer NOT NULL,
        "is_active" boolean NOT NULL,
        "created_at" timestamp with time zone NOT NULL,
        "updated_at" timestamp with time zone NOT NULL,
        "is_keeper" boolean NOT NULL
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "public"."product_shop_merge_backup_1796311200000" (
        "product_id" integer PRIMARY KEY,
        "original_shop_id" integer NOT NULL
      )
    `);
    await queryRunner.query(`
      INSERT INTO "public"."server_shop_merge_backup_1796311200000"
        ("shop_id", "server_id", "is_active", "created_at", "updated_at", "is_keeper")
      SELECT
        "shop"."id",
        "shop"."server_id",
        "shop"."is_active",
        "shop"."created_at",
        "shop"."updated_at",
        "shop"."id" = "groups"."keeper_id"
      FROM "public"."shops" AS "shop"
      JOIN (
        SELECT "server_id", MIN("id") AS "keeper_id"
        FROM "public"."shops"
        GROUP BY "server_id"
        HAVING COUNT(*) > 1
      ) AS "groups" ON "groups"."server_id" = "shop"."server_id"
    `);
    await queryRunner.query(`
      INSERT INTO "public"."product_shop_merge_backup_1796311200000"
        ("product_id", "original_shop_id")
      SELECT "product"."id", "product"."shop_id"
      FROM "public"."products" AS "product"
      JOIN "public"."server_shop_merge_backup_1796311200000" AS "backup"
        ON "backup"."shop_id" = "product"."shop_id"
      WHERE NOT "backup"."is_keeper"
    `);
    await queryRunner.query(`
      WITH "shop_groups" AS (
        SELECT
          "server_id",
          MIN("id") AS "keeper_id",
          BOOL_OR("is_active") AS "is_active",
          MIN("created_at") AS "created_at",
          MAX("updated_at") AS "updated_at"
        FROM "public"."shops"
        GROUP BY "server_id"
        HAVING COUNT(*) > 1
      )
      UPDATE "public"."shops" AS "keeper"
      SET
        "is_active" = "shop_groups"."is_active",
        "created_at" = "shop_groups"."created_at",
        "updated_at" = GREATEST("shop_groups"."updated_at", now())
      FROM "shop_groups"
      WHERE "keeper"."id" = "shop_groups"."keeper_id"
    `);
    await queryRunner.query(`
      WITH "shop_keepers" AS (
        SELECT "server_id", MIN("id") AS "keeper_id"
        FROM "public"."shops"
        GROUP BY "server_id"
        HAVING COUNT(*) > 1
      )
      UPDATE "public"."products" AS "product"
      SET "shop_id" = "shop_keepers"."keeper_id"
      FROM "shop_keepers"
      JOIN "public"."shops" AS "duplicate"
        ON "duplicate"."server_id" = "shop_keepers"."server_id"
       AND "duplicate"."id" <> "shop_keepers"."keeper_id"
      WHERE "product"."shop_id" = "duplicate"."id"
    `);
    await queryRunner.query(`
      DELETE FROM "public"."shops" AS "duplicate"
      USING "public"."shops" AS "keeper"
      WHERE "duplicate"."server_id" = "keeper"."server_id"
        AND "duplicate"."id" > "keeper"."id"
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "server_owners_single_owner_idx"
      ON "public"."server_owners" ("server_id")
      WHERE "role" = 'OWNER'
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "shops_server_id_key"
      ON "public"."shops" ("server_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS "public"."shops_server_id_key"',
    );
    await queryRunner.query(
      'DROP INDEX IF EXISTS "public"."server_owners_single_owner_idx"',
    );
    await queryRunner.query(`
      ALTER TABLE "public"."shops"
      ALTER COLUMN "server_id" DROP NOT NULL
    `);
    await queryRunner.query(
      `
        INSERT INTO "public"."shops"
          ("id", "server_id", "is_active", "created_at", "updated_at")
        SELECT "shop_id", "server_id", "is_active", "created_at", "updated_at"
        FROM "public"."server_shop_merge_backup_1796311200000"
        ON CONFLICT ("id") DO NOTHING
      `,
    );
    await queryRunner.query(
      `
        UPDATE "public"."products" AS "product"
        SET "shop_id" = "backup"."original_shop_id"
        FROM "public"."product_shop_merge_backup_1796311200000" AS "backup"
        WHERE "product"."id" = "backup"."product_id"
      `,
    );
    await queryRunner.query(
      `
        UPDATE "public"."shops" AS "shop"
        SET
          "server_id" = "backup"."server_id",
          "is_active" = "backup"."is_active",
          "created_at" = "backup"."created_at",
          "updated_at" = "backup"."updated_at"
        FROM "public"."server_shop_merge_backup_1796311200000" AS "backup"
        WHERE "shop"."id" = "backup"."shop_id"
      `,
    );
    await queryRunner.query(`
      SELECT setval(
        pg_get_serial_sequence('public.shops', 'id'),
        COALESCE(MAX("id"), 1),
        MAX("id") IS NOT NULL
      )
      FROM "public"."shops"
    `);
    await queryRunner.query(
      'DROP TABLE "public"."product_shop_merge_backup_1796311200000"',
    );
    await queryRunner.query(
      'DROP TABLE "public"."server_shop_merge_backup_1796311200000"',
    );
  }
}
