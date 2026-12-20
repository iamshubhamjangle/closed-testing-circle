ALTER TABLE "thread_post" ADD COLUMN "check_in_id" uuid;--> statement-breakpoint
ALTER TABLE "thread_post" ADD COLUMN "feedback_day" integer;--> statement-breakpoint
ALTER TABLE "thread_post" ADD CONSTRAINT "thread_post_check_in_id_check_in_id_fk" FOREIGN KEY ("check_in_id") REFERENCES "public"."check_in"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "thread_post" ADD CONSTRAINT "thread_post_check_in_id_unique" UNIQUE("check_in_id");--> statement-breakpoint
INSERT INTO "thread_post" ("cohort_id", "app_id", "author_id", "check_in_id", "feedback_day", "body", "created_at")
SELECT "cohort_id", "app_id", "tester_id", "id", "day", "feedback", "created_at" FROM "check_in"
WHERE coalesce(btrim("feedback"), '') <> '';
