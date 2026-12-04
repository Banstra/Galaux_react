import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPostUpdateAuditAction1796380000000 implements MigrationInterface {
  name = 'AddPostUpdateAuditAction1796380000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TYPE "public"."user_logs_action_enum"
      ADD VALUE IF NOT EXISTS 'POST_UPDATE' AFTER 'POST_CREATE'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM "public"."user_logs"
          WHERE "action" = 'POST_UPDATE'
        ) THEN
          RAISE EXCEPTION
            'Cannot remove POST_UPDATE while audit entries use it';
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
        'POST_DELETE',
        'COMMENT_CREATE',
        'COMMENT_DELETE',
        'BAN',
        'UNBAN',
        'WARN',
        'FRIEND_REQUEST',
        'FRIEND_ACCEPT',
        'SERVER_CREATE',
        'SERVER_MOD_ADD'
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
