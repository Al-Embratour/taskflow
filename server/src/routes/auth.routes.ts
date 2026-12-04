import { Router } from "express";
import { authController } from "../controllers/auth.controller.js";
import { authenticate } from "../middlewares/authenticate.js";
import { authRateLimiter } from "../middlewares/rate-limit.js";
import { validate } from "../middlewares/validate.js";
import {
    loginSchema,
    registerSchema,
    updatePasswordSchema,
    updateUsernameSchema,
} from "../validators/auth.validator.js";
// Routes only declare: URL + method -> middlewares -> controller.
export const authRoutes = Router();

authRoutes.post("/register", authRateLimiter, validate({ body: registerSchema }), authController.register);
authRoutes.post("/login", authRateLimiter, validate({ body: loginSchema }), authController.login);
authRoutes.post("/logout", authController.logout);
authRoutes.get("/me", authenticate, authController.me);
authRoutes.patch(
    "/username",
    authenticate,
    authRateLimiter,
    validate({ body: updateUsernameSchema }),
    authController.updateUsername,
);
authRoutes.patch(
    "/password",
    authenticate,
    authRateLimiter,
    validate({ body: updatePasswordSchema }),
    authController.updatePassword,
);
