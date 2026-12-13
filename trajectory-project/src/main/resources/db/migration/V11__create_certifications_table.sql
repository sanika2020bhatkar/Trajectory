CREATE TABLE certifications (
    id             BIGINT        NOT NULL AUTO_INCREMENT,
    user_id        BIGINT        NOT NULL,
    name           VARCHAR(150)  NOT NULL,
    provider       VARCHAR(150)  NULL,
    credential_id  VARCHAR(100)  NULL,
    credential_url VARCHAR(2048) NULL,
    issue_date     DATE          NULL,
    expiry_date    DATE          NULL,
    file_id        BIGINT        NULL,
    created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_certifications PRIMARY KEY (id),
    CONSTRAINT fk_cert_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_cert_file FOREIGN KEY (file_id) REFERENCES stored_files (id) ON DELETE SET NULL,
    CONSTRAINT uk_cert_file UNIQUE (file_id),
    INDEX idx_cert_user (user_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
