CREATE TABLE educations (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    user_id        BIGINT       NOT NULL,
    institution    VARCHAR(150) NOT NULL,
    degree         VARCHAR(150) NOT NULL,
    field_of_study VARCHAR(150) NULL,
    location       VARCHAR(150) NULL,
    grade          VARCHAR(50)  NULL,
    start_date     DATE         NOT NULL,
    end_date       DATE         NOT NULL,
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_educations PRIMARY KEY (id),
    CONSTRAINT fk_edu_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_edu_user (user_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
