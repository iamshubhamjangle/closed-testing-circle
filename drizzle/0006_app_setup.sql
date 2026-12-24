CREATE TABLE "app_setup" (
	"app_id" uuid PRIMARY KEY NOT NULL,
	"done_steps" text[] DEFAULT '{}' NOT NULL,
	"review_sent_at" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app_setup" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "app_setup" ADD CONSTRAINT "app_setup_app_id_app_id_fk" FOREIGN KEY ("app_id") REFERENCES "public"."app"("id") ON DELETE cascade ON UPDATE no action;