import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddServerAuditActions1796384000000 implements MigrationInterface {
  name = 'AddServerAuditActions1796384000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TYPE "public"."user_logs_action_enum"
      ADD VALUE IF NOT EXISTS 'SERVER_UPDATE'
    `);
    await queryRunner.query(`
      ALTER TYPE "public"."user_logs_action_enum"
      ADD VALUE IF NOT EXISTS 'SERVER_DELETE'
    `);
    await queryRunner.query(`
      ALTER TYPE "public"."user_logs_action_enum"
      ADD VALUE IF NOT EXISTS 'SERVER_ACCESS_DENIED'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM "public"."user_logs"
          WHERE "action" IN (
            'SERVER_UPDATE',
            'SERVER_DELETE',
            'SERVER_ACCESS_DENIED'
          )
        ) THEN
          RAISE EXCEPTION
            'Cannot remove server actions while audit entries use them';
        END IF;
      END;
      $$
    `);
    await queryRunner.query(`
      ALTER TYPE "public"."user_logs_action_enum"
      RENAME TO "user_logs_action_enum_old"
    `);
    await queryRunner.query(`
      CREATE TYPE "public"."user_logs_action_enum" AS ENUM(
        'LOGIN',
        'LOGOUT',
        'REGISTER',
        'PASSWORD_CHANGE',
        'PROFILE_UPDATE',
        'PURCHASE',
        'PURCHASE_FAILED',
        'REFUND',
        'BALANCE_TOPUP',
        'POST_CREATE',
        'POST_UPDATE',
        'POST_DELETE',
        'COMMENT_CREATE',
        'COMMENT_DELETE',
        'BAN',
        'UNBAN',
        'WARN',
        'FRIEND_REQUEST',
        'FRIEND_ACCEPT',
        'FRIEND_DECLINE',
        'FRIEND_BLOCK',
        'FRIEND_REMOVE',
        'SERVER_CREATE',
        'SERVER_MOD_ADD',
        'POST_LIKE',
        'POST_UNLIKE',
        'COMMENT_LIKE',
        'COMMENT_UNLIKE'
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "public"."user_logs"
      ALTER COLUMN "action" TYPE "public"."user_logs_action_enum"
      USING "action"::text::"public"."user_logs_action_enum"
    `);
    await queryRunner.query(`
      DROP TYPE "public"."user_logs_action_enum_old"
    `);
  }
}
