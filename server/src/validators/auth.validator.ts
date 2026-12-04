import { z } from "zod";
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH } from "../config/constants.js";

// Validation rules for sign-up and sign-in live here. Change a rule here and it applies everywhere.

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address").max(254, "Email is too long"));

const username = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 character")
  .max(30, "Username must be at most 30 character")
  .regex(/^[a-z0-9_]+$/, "Username can only contain lowercase letters, numbers, and underscores");

const fitsBcrypt = (value: string) => Buffer.byteLength(value, "utf8") <= PASSWORD_MAX_BYTES;
const tooLong = `Password is too long (maximum ${PASSWORD_MAX_BYTES} bytes)`;
const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`)
  .refine(fitsBcrypt, tooLong);

export const registerSchema = z.strictObject({
  username,
  email,
  password: newPasswordSchema,
});

// Login only checks the shape, so tightening the sign-up rules later never locks existing users out.
export const loginSchema = z.strictObject({
  username,
  password: z.string().min(1, "Enter your password").refine(fitsBcrypt, tooLong),
});

export const updateUsernameSchema = z.strictObject({
  currentPassword: z.string().min(1, "Enter your current password").refine(fitsBcrypt, tooLong),
  newUsername: username,
});

export const updatePasswordSchema = z.strictObject({
  currentPassword: z.string().min(1, "Enter your current password").refine(fitsBcrypt, tooLong),
  newPassword: newPasswordSchema,
});


export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateUsernameInput = z.infer<typeof updateUsernameSchema>;
export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;