-- v1.6: the date the user wants to check back on an application (FR-APP-14).
-- The dashboard lists active applications whose follow-up date has come (FR-DSH-07, BR-22).
ALTER TABLE job_applications
    ADD COLUMN follow_up_date DATE NULL AFTER application_date;

CREATE INDEX idx_app_user_follow_up ON job_applications (user_id, follow_up_date);
