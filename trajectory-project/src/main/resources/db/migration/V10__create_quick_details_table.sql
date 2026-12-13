CREATE TABLE quick_details (
    id           BIGINT        NOT NULL AUTO_INCREMENT,
    user_id      BIGINT        NOT NULL,
    label        VARCHAR(60)   NOT NULL,
    detail_value VARCHAR(2000) NOT NULL,
    position     INT           NOT NULL,
    created_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_quick_details PRIMARY KEY (id),
    CONSTRAINT fk_quick_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_quick_user_position (user_id, position)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
