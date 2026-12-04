// Fixed values shared across the backend. Change them here, not in the files that use them.

export const SESSION_COOKIE_NAME = "token";
export const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8 hours
export const JWT_ISSUER = "taskflow";

export const JSON_BODY_LIMIT = "10kb";

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_BYTES = 72; // bcrypt silently ignores anything past 72 bytes

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export const TASK_PRIORITIES = ["low", "medium", "high"] as const;
export const TASK_TITLE_MAX = 120;
export const TASK_DESCRIPTION_MAX = 2000;
