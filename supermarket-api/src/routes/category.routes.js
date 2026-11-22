import { Router } from "express";
import * as c from "../controllers/categoryController.js";
import { auth } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { categoryCreate, categoryUpdate, idParam } from "../validators/index.js";

const router = Router();
router.use(auth);
router.get("/", c.list);
router.get("/:id", validate(idParam, "params"), c.getOne);
router.post("/", authorize("admin"), validate(categoryCreate), c.create);
router.put("/:id", authorize("admin"), validate(idParam, "params"), validate(categoryUpdate), c.update);
router.delete("/:id", authorize("admin"), validate(idParam, "params"), c.remove);

export default router;

/*
GET /api/categories
GET /api/categories/<id>
POST /api/categories
PUT /api/categories/<id>
DELETE /api/categories/<id>
*/
