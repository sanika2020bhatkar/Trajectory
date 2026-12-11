CREATE TABLE resumes (
    id                  BIGINT       NOT NULL AUTO_INCREMENT,
    user_id             BIGINT       NOT NULL,
    name                VARCHAR(100) NOT NULL,
    last_version_number INT          NOT NULL DEFAULT 0,
    created_at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_resumes PRIMARY KEY (id),
    CONSTRAINT fk_resume_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_resume_user (user_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE resume_versions (
    id             BIGINT    NOT NULL AUTO_INCREMENT,
    resume_id      BIGINT    NOT NULL,
    version_number INT       NOT NULL,
    file_id        BIGINT    NOT NULL,
    created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_resume_versions PRIMARY KEY (id),
    CONSTRAINT fk_version_resume FOREIGN KEY (resume_id) REFERENCES resumes (id) ON DELETE CASCADE,
    CONSTRAINT fk_version_file FOREIGN KEY (file_id) REFERENCES stored_files (id) ON DELETE CASCADE,
    CONSTRAINT uk_version_resume_number UNIQUE (resume_id, version_number),
    CONSTRAINT uk_version_file UNIQUE (file_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
