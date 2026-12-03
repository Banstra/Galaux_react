import { DataSourceOptions } from 'typeorm';
import { join } from 'path';

function requiredEnvironmentValue(
  env: NodeJS.ProcessEnv,
  name: string,
): string {
  const value = env[name];
  if (value === undefined || value.length === 0) {
    throw new Error(`Missing required database environment variable: ${name}`);
  }
  return value;
}

export function createDatabaseOptions(
  env: NodeJS.ProcessEnv = process.env,
): DataSourceOptions {
  const port = Number(env.DATABASE_PORT ?? 5432);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DATABASE_PORT must be an integer between 1 and 65535');
  }

  const options: DataSourceOptions = {
    type: 'postgres',
    host: requiredEnvironmentValue(env, 'DATABASE_HOST'),
    port,
    username: requiredEnvironmentValue(env, 'DATABASE_USERNAME'),
    password: requiredEnvironmentValue(env, 'DATABASE_PASSWORD'),
    database: requiredEnvironmentValue(env, 'DATABASE_NAME'),
    entities: [join(__dirname, '..', '**', '*.entity{.ts,.js}')],
    migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
    migrationsTableName: 'migrations',
    synchronize: false,
    extra: {
      connectionLimit: 10,
      connectTimeout: 10000,
    },
    logging: env.NODE_ENV === 'development',
  };
  return options;
}
