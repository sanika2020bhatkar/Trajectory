ALTER TABLE job_applications
    ADD COLUMN resume_version_id BIGINT NULL AFTER notes;

ALTER TABLE job_applications
    ADD INDEX idx_app_resume_version (resume_version_id);

ALTER TABLE job_applications
    ADD CONSTRAINT fk_app_resume_version FOREIGN KEY (resume_version_id)
        REFERENCES resume_versions (id) ON DELETE SET NULL;
