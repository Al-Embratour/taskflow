import type { Request, Response } from "express";
import { getUserId } from "../middlewares/authenticate.js";
import { authService } from "../services/auth.service.js";
import { clearSessionCookie, setSessionCookie } from "../utils/cookies.js";
import type {
  LoginInput,
  RegisterInput,
  UpdatePasswordInput,
  UpdateUsernameInput,
} from "../validators/auth.validator.js";

// Controllers translate HTTP <-> service calls: read the request, call a service, send the response.
// No business rules and no SQL here.

export const authController = {
  async register(req: Request, res: Response): Promise<void> {
    const { user, token } = await authService.register(req.body as RegisterInput);
    setSessionCookie(res, token);
    res.status(201).json({ user });
  },

  async login(req: Request, res: Response): Promise<void> {
    const { user, token } = await authService.login(req.body as LoginInput);
    setSessionCookie(res, token);
    res.json({ user });
  },

  logout(_req: Request, res: Response): void {
    clearSessionCookie(res);
    res.status(204).end();
  },

  async me(req: Request, res: Response): Promise<void> {
    const user = await authService.getCurrentUser(getUserId(req));
    res.json({ user });
  },

  async updateUsername(req: Request, res: Response): Promise<void> {
    const user = await authService.updateUsername(
      getUserId(req),
      req.body as UpdateUsernameInput,
    );

    res.json({ user });
  },
  async updatePassword(req: Request, res: Response): Promise<void> {
    const user = await authService.updatePassword(
      getUserId(req),
      req.body as UpdatePasswordInput,
    );

    res.json({ user });
  },
};
