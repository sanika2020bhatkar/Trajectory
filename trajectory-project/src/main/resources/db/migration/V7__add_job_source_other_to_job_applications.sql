-- v1.3: where the job was found, typed by the user when the source is "Other" (BR-15).
ALTER TABLE job_applications
    ADD COLUMN job_source_other VARCHAR(100) NULL AFTER job_source;
