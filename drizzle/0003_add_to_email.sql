-- SQLite cannot add a NOT NULL column without a default when rows already exist.
-- Add nullable first, backfill, then enforce NOT NULL via table rebuild (later).
ALTER TABLE `requests` ADD `to_email` text;

-- best-effort backfill from brokers table (if broker_id is present)
UPDATE `requests`
SET `to_email` = (
  SELECT `email` FROM `brokers` WHERE `brokers`.`id` = `requests`.`broker_id`
)
WHERE `to_email` IS NULL;

-- fallback for any remaining NULLs (won't be used for new rows)
UPDATE `requests`
SET `to_email` = ''
WHERE `to_email` IS NULL;