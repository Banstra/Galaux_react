import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUserRoles1796302800000 implements MigrationInterface {
  name = 'CreateUserRoles1796302800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "public"."user_roles" (
        "user_id" integer NOT NULL,
        "role" "public"."roles" NOT NULL,
        CONSTRAINT "PK_user_roles_user_id_role" PRIMARY KEY ("user_id", "role"),
        CONSTRAINT "FK_user_roles_user_id"
          FOREIGN KEY ("user_id") REFERENCES "public"."users"("id")
          ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "user_roles_role_idx" ON "public"."user_roles" ("role")',
    );
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'users'
            AND column_name = 'role'
        ) THEN
          INSERT INTO "public"."user_roles" ("user_id", "role")
          SELECT "id", COALESCE("role", 'PLAYER'::"public"."roles")
          FROM "public"."users"
          ON CONFLICT DO NOTHING;

          DROP INDEX IF EXISTS "public"."users_role_idx";
          ALTER TABLE "public"."users" DROP COLUMN "role";
        END IF;
      END;
      $$
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT "user_id"
          FROM "public"."user_roles"
          GROUP BY "user_id"
          HAVING COUNT(*) > 1
        ) THEN
          RAISE EXCEPTION
            'Cannot revert user roles migration while users have multiple roles';
        END IF;
      END;
      $$
    `);
    await queryRunner.query(
      'ALTER TABLE "public"."users" ADD COLUMN "role" "public"."roles"',
    );
    await queryRunner.query(`
      UPDATE "public"."users" AS "users"
      SET "role" = "user_roles"."role"
      FROM "public"."user_roles" AS "user_roles"
      WHERE "user_roles"."user_id" = "users"."id"
    `);
    await queryRunner.query(
      'CREATE INDEX "users_role_idx" ON "public"."users" ("role")',
    );
    await queryRunner.query('DROP TABLE "public"."user_roles"');
  }
}
