ALTER TABLE users
ADD COLUMN username TEXT;

UPDATE users
SET username = 'u_' || left(replace(id::text, '-', ''), 28)
WHERE username IS NULL;

ALTER TABLE users
ALTER COLUMN username SET NOT NULL;

ALTER TABLE users
ADD CONSTRAINT users_username_unique UNIQUE (username);

ALTER TABLE users
ADD CONSTRAINT users_username_format
CHECK (
    username = lower(username)
    AND char_length(username) BETWEEN 3 AND 30
    AND username ~ '^[a-z0-9_]+$'
);