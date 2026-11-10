CREATE TABLE application_status_history (
                                            id             BIGINT       NOT NULL AUTO_INCREMENT,
                                            application_id BIGINT       NOT NULL,
                                            from_status    VARCHAR(20)  NULL,
                                            to_status      VARCHAR(20)  NOT NULL,
                                            note           VARCHAR(500) NULL,
                                            changed_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                            CONSTRAINT pk_application_status_history PRIMARY KEY (id),
                                            CONSTRAINT fk_hist_application FOREIGN KEY (application_id) REFERENCES job_applications (id) ON DELETE CASCADE,
                                            INDEX idx_hist_app_changed (application_id, changed_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;