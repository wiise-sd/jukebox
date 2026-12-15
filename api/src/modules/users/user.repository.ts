import { eq } from 'drizzle-orm';
import { db } from '../../config/database.js';
import { users, type NewUser, type User } from '../../db/schema.js';

export const userRepository = {
  async findByKey(nicknameKey: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.nicknameKey, nicknameKey)).limit(1);
    return user;
  },

  /** `undefined` se o apelido já existe: quem garante que é único é o banco. */
  async create(user: NewUser): Promise<User | undefined> {
    const [created] = await db.insert(users).values(user).onConflictDoNothing().returning();
    return created;
  },
};
