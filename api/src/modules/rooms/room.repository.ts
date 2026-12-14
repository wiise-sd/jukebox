import { eq } from 'drizzle-orm';
import { db } from '../../config/database.js';
import { rooms, type Room } from '../../db/schema.js';

export const roomRepository = {
  async findBySlug(slug: string): Promise<Room | undefined> {
    const [room] = await db.select().from(rooms).where(eq(rooms.slug, slug)).limit(1);
    return room;
  },
};
