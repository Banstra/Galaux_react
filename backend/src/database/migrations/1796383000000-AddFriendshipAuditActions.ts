import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFriendshipAuditActions1796383000000 implements MigrationInterface {
  name = 'AddFriendshipAuditActions1796383000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TYPE "public"."user_logs_action_enum"
      ADD VALUE IF NOT EXISTS 'FRIEND_DECLINE'
    `);
    await queryRunner.query(`
      ALTER TYPE "public"."user_logs_action_enum"
      ADD VALUE IF NOT EXISTS 'FRIEND_BLOCK'
    `);
    await queryRunner.query(`
      ALTER TYPE "public"."user_logs_action_enum"
      ADD VALUE IF NOT EXISTS 'FRIEND_REMOVE'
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
            'FRIEND_DECLINE',
            'FRIEND_BLOCK',
            'FRIEND_REMOVE'
          )
        ) THEN
          RAISE EXCEPTION
            'Cannot remove friendship actions while audit entries use them';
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
