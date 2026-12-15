ALTER TABLE "queue_items" ADD COLUMN "added_by_avatar" varchar(16);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "avatar" varchar(16) DEFAULT '🎵' NOT NULL;