CREATE TYPE "public"."queue_status" AS ENUM('QUEUED', 'PLAYING', 'PLAYED', 'SKIPPED');--> statement-breakpoint
CREATE TABLE "queue_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_id" uuid NOT NULL,
	"youtube_video_id" varchar(11) NOT NULL,
	"title" varchar(255) NOT NULL,
	"thumbnail_url" text NOT NULL,
	"added_by" varchar(40) NOT NULL,
	"status" "queue_status" DEFAULT 'QUEUED' NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"played_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" varchar(64) NOT NULL,
	"name" varchar(120) NOT NULL,
	"host_pin_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rooms_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "queue_items" ADD CONSTRAINT "queue_items_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_queue_room_status_pos" ON "queue_items" USING btree ("room_id","status","position");--> statement-breakpoint
CREATE INDEX "idx_queue_room_video_status" ON "queue_items" USING btree ("room_id","youtube_video_id","status");