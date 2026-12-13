-- v1.4.1: Auto-fill was removed, so its daily-limit table goes too.
-- V8 stays as it is: migrations that have run are never edited or deleted.
DROP TABLE IF EXISTS autofill_usage;
