import { Pool, PoolConfig } from 'pg';

/**
 * Builds a PostgreSQL connection pool using explicit DB_* variables when provided,
 * falling back to DATABASE_URL when discrete host settings are absent.
 */
export function createDatabasePool(): Pool {
  const config: PoolConfig = process.env.DB_HOST
    ? {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT ?? 5432),
        user: process.env.DB_USER ?? 'postgres',
        password: process.env.DB_PASSWORD ?? 'postgres',
        database: process.env.DB_NAME ?? 'subscription_db'
      }
    : {
        connectionString:
          process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/subscription_db'
      };

  return new Pool(config);
}
