ALTER TABLE `requests` ADD `identity_email` text NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `from_email` text NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `send_from_mode` text NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `subject` text NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `body` text NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `provider_message_id` text;--> statement-breakpoint
ALTER TABLE `requests` ADD `error` text;