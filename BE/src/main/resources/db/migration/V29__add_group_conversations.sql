ALTER TABLE conversations
    ADD COLUMN conversation_type VARCHAR(10) NOT NULL DEFAULT 'DIRECT' AFTER id,
    ADD COLUMN title VARCHAR(100) NULL AFTER conversation_type,
    ADD COLUMN created_by BIGINT NULL AFTER title,
    ADD CONSTRAINT fk_conversations_created_by FOREIGN KEY (created_by) REFERENCES users (id);

ALTER TABLE conversations DROP CHECK chk_conversations_canonical_pair;
ALTER TABLE conversations DROP INDEX uk_conversations_user_pair;

ALTER TABLE conversations
    MODIFY user_low_id BIGINT NULL,
    MODIFY user_high_id BIGINT NULL;

ALTER TABLE conversations
    ADD CONSTRAINT chk_conversations_shape CHECK (
        (conversation_type = 'DIRECT'
            AND user_low_id IS NOT NULL
            AND user_high_id IS NOT NULL
            AND user_low_id < user_high_id
            AND title IS NULL)
        OR
        (conversation_type = 'GROUP'
            AND user_low_id IS NULL
            AND user_high_id IS NULL
            AND title IS NOT NULL)
    );

CREATE UNIQUE INDEX uk_conversations_direct_pair ON conversations (user_low_id, user_high_id);
