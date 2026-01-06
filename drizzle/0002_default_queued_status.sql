PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`broker_id` text,
	`status` text DEFAULT 'QUEUED',
	`identity_email` text NOT NULL,
	`from_email` text NOT NULL,
	`send_from_mode` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`provider_message_id` text,
	`error` text,
	`created_at` integer DEFAULT (unixepoch()),
	`updated_at` integer DEFAULT (unixepoch()),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`broker_id`) REFERENCES `brokers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_requests`("id", "user_id", "broker_id", "status", "identity_email", "from_email", "send_from_mode", "subject", "body", "provider_message_id", "error", "created_at", "updated_at") SELECT "id", "user_id", "broker_id", "status", "identity_email", "from_email", "send_from_mode", "subject", "body", "provider_message_id", "error", "created_at", "updated_at" FROM `requests`;--> statement-breakpoint
DROP TABLE `requests`;--> statement-breakpoint
ALTER TABLE `__new_requests` RENAME TO `requests`;--> statement-breakpoint
PRAGMA foreign_keys=ON;