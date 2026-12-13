CREATE TABLE autofill_usage (
    user_id    BIGINT NOT NULL,
    usage_date DATE   NOT NULL,
    fill_count INT    NOT NULL DEFAULT 0,
    CONSTRAINT pk_autofill_usage PRIMARY KEY (user_id, usage_date),
    CONSTRAINT fk_autofill_usage_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
