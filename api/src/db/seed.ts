import { db } from '../config/database.js';
import { env } from '../config/env.js';
import { hashPin } from '../shared/pin.js';
import { rooms } from './schema.js';

// Sala única do MVP. Rodar de novo atualiza o PIN.
const hostPinHash = hashPin(env.HOST_PIN);
await db
  .insert(rooms)
  .values({ slug: 'principal', name: 'Principal', hostPinHash })
  .onConflictDoUpdate({ target: rooms.slug, set: { hostPinHash } });
await db.$client.end();
