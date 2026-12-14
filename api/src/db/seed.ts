import { db } from '../config/database.js';
import { env } from '../config/env.js';
import { rooms } from './schema.js';

// Sala única do MVP. Rodar de novo atualiza o PIN.
await db
  .insert(rooms)
  .values({ slug: 'principal', name: 'Principal', hostPin: env.HOST_PIN })
  .onConflictDoUpdate({ target: rooms.slug, set: { hostPin: env.HOST_PIN } });
await db.$client.end();
