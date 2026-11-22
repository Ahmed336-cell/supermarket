import { Router } from "express";
import { register, login, logout, getMe } from "../controllers/authController.js";
import { auth } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { registerBody, loginBody } from "../validators/index.js";

const router = Router();

router.post("/register", auth, authorize("admin"), validate(registerBody), register);
router.post("/login", validate(loginBody), login);
router.post("/logout", auth, logout);
router.get("/me", auth, getMe);

export default router;

/*
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET /api/auth/me
*/
