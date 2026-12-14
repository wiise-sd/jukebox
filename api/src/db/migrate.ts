import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db } from '../config/database.js';

await migrate(db, { migrationsFolder: './drizzle' });
await db.$client.end();
