CREATE TABLE projects (
    id           BIGINT        NOT NULL AUTO_INCREMENT,
    user_id      BIGINT        NOT NULL,
    name         VARCHAR(150)  NOT NULL,
    description  TEXT          NULL,
    technologies VARCHAR(500)  NULL,
    project_url  VARCHAR(2048) NULL,
    source_url   VARCHAR(2048) NULL,
    start_month  DATE          NULL,
    end_month    DATE          NULL,
    created_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_projects PRIMARY KEY (id),
    CONSTRAINT fk_project_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_project_user (user_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE experiences (
    id              BIGINT       NOT NULL AUTO_INCREMENT,
    user_id         BIGINT       NOT NULL,
    job_title       VARCHAR(150) NOT NULL,
    company_name    VARCHAR(150) NOT NULL,
    location        VARCHAR(150) NULL,
    employment_type VARCHAR(20)  NULL,
    start_month     DATE         NOT NULL,
    end_month       DATE         NULL,
    description     TEXT         NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_experiences PRIMARY KEY (id),
    CONSTRAINT fk_exp_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_exp_user (user_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
