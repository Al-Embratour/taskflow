import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import pg from "pg";
import { env } from "../config/env.js";
import { ConflictError, UnauthorizedError } from "../errors/app-errors.js";
import { userRepository } from "../repositories/user.repository.js";
import type { User } from "../types/models.js";
import { signSessionToken } from "../utils/token.js";
import type {
  LoginInput,
  RegisterInput,
  UpdatePasswordInput,
  UpdateUsernameInput,
} from "../validators/auth.validator.js";


const UNIQUE_VIOLATION = "23505"; // PostgreSQL error code for "this value already exists"

// A real bcrypt hash of a random password. When someone logs in with an unknown username we still
// compare against it, so the response takes the same time and does not reveal which usernames exist.
const DUMMY_HASH = bcrypt.hashSync(randomBytes(16).toString("hex"), env.BCRYPT_ROUNDS);

export interface AuthResult {
  user: User;
  token: string;
}

export const authService = {
  async register({ username, email, password }: RegisterInput): Promise<AuthResult> {
    const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
    try {
      const user = await userRepository.create(username, email, passwordHash);
      const tokenVersion = await userRepository.getTokenVersion(user.id);

      if (tokenVersion === null) {
        throw new Error("Failed to retrieve token version after registration");
      }

      return { user, token: signSessionToken(user.id, tokenVersion) };

    } catch (error) {
      // The UNIQUE constraint in the database is the real guard, even if two requests race.
      if (error instanceof pg.DatabaseError && error.code === UNIQUE_VIOLATION) {
        throw new ConflictError("Could not create an account with those details");
      }
      throw error;
    }
  },

  async login({ username, password }: LoginInput): Promise<AuthResult> {
    const found = await userRepository.findByUsername(username);
    const passwordMatches = await bcrypt.compare(password, found?.passwordHash ?? DUMMY_HASH);
    if (!found || !passwordMatches) {
      throw new UnauthorizedError("Incorrect username or password"); // same message for both cases
    }
    const user: User = { id: found.id, username: found.username, email: found.email };
    const tokenVersion = await userRepository.getTokenVersion(user.id);

    if (tokenVersion === null) {
      throw new UnauthorizedError();
    }

    return { user, token: signSessionToken(user.id, tokenVersion) };
  },

  async getCurrentUser(userId: string): Promise<User> {
    const user = await userRepository.findById(userId);
    if (!user) throw new UnauthorizedError(); // token is valid but the account no longer exists
    return user;
  },

  async updateUsername(
    userId: string,
    { currentPassword, newUsername }: UpdateUsernameInput,
  ): Promise<User> {
    const user = await userRepository.findByIdWithPassword(userId);

    if (!user) {
      throw new UnauthorizedError();
    }

    const passwordMatches = await bcrypt.compare(currentPassword, user.passwordHash);

    if (!passwordMatches) {
      throw new UnauthorizedError("Current password is incorrect");
    }

    try {
      const updatedUser = await userRepository.updateUsername(userId, newUsername);

      if (!updatedUser) {
        throw new UnauthorizedError();
      }

      return updatedUser;
    } catch (error) {
      if (error instanceof pg.DatabaseError && error.code === UNIQUE_VIOLATION) {
        throw new ConflictError("Username is already taken");
      }

      throw error;
    }
  },
  async updatePassword(
    userId: string,
    { currentPassword, newPassword }: UpdatePasswordInput,
  ): Promise<User> {
    const user = await userRepository.findByIdWithPassword(userId);

    if (!user) {
      throw new UnauthorizedError();
    }

    const passwordMatches = await bcrypt.compare(
      currentPassword,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedError("Current password is incorrect");
    }

    const passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_ROUNDS);

    await userRepository.updatePasswordAndRevokeSessions(userId, passwordHash);

    return {
      id: user.id,
      username: user.username,
      email: user.email,
    };
  },
};
