import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema.js';
import * as dotenv from 'dotenv';

dotenv.config();

// Validate DATABASE_URL exists
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is required');
}

/**
 * PostgreSQL connection instance
 * Uses connection pooling for optimal performance
 */
let sql: postgres.Sql | null = null;
let db: ReturnType<typeof drizzle> | null = null;

/**
 * Get or create the database client
 * Implements singleton pattern to reuse connection pool
 */
export function getDb() {
  if (!db) {
    sql = postgres(process.env.DATABASE_URL!, {
      max: 10, // connection pool size
      idle_timeout: 20,
      connect_timeout: 10,
    });
    db = drizzle(sql, { schema });
  }
  return db;
}

/**
 * Close database connection
 * Call this when shutting down the application
 */
export async function closeDb() {
  if (sql) {
    await sql.end();
    sql = null;
    db = null;
  }
}

/**
 * Test database connection
 * Returns true if connection is successful, false otherwise
 */
export async function testConnection(): Promise<boolean> {
  try {
    if (!sql) {
      getDb(); // Initialize connection
    }
    if (sql) {
      await sql`SELECT 1`;
      return true;
    }
    return false;
  } catch (error) {
    console.error('Database connection test failed:', error);
    return false;
  }
}

// Export schema and types
export { schema };
export * from './schema.js';
