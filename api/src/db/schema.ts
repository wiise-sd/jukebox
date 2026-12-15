import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  integer,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';

export const queueStatusEnum = pgEnum('queue_status', [
  'QUEUED',
  'PLAYING',
  'PLAYED',
  'SKIPPED',
]);

export const rooms = pgTable('rooms', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: varchar('slug', { length: 64 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  hostPinHash: text('host_pin_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  nickname: varchar('nickname', { length: 40 }).notNull(), // como a pessoa digitou
  // em minúsculas: é o que impede "Ana" e "ana" de serem duas contas
  nicknameKey: varchar('nickname_key', { length: 40 }).notNull().unique(),
  pinHash: text('pin_hash').notNull(),
  avatar: varchar('avatar', { length: 16 }).default('🎵').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const queueItems = pgTable(
  'queue_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    youtubeVideoId: varchar('youtube_video_id', { length: 11 }).notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    thumbnailUrl: text('thumbnail_url').notNull(),
    addedBy: varchar('added_by', { length: 40 }).notNull(),
    addedByAvatar: varchar('added_by_avatar', { length: 16 }),
    status: queueStatusEnum('status').default('QUEUED').notNull(),
    position: integer('position').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    playedAt: timestamp('played_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_queue_room_status_pos').on(table.roomId, table.status, table.position),
    index('idx_queue_room_video_status').on(table.roomId, table.youtubeVideoId, table.status),
  ]
);

export type Room = typeof rooms.$inferSelect;
export type NewRoom = typeof rooms.$inferInsert;
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type QueueItem = typeof queueItems.$inferSelect;
export type NewQueueItem = typeof queueItems.$inferInsert;
