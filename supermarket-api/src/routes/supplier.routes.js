import { Router } from "express";
import * as s from "../controllers/supplierController.js";
import { auth } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { supplierCreate, supplierUpdate, idParam } from "../validators/index.js";

const router = Router();
router.use(auth);
router.get("/", s.list);
router.get("/:id", validate(idParam, "params"), s.getOne);
router.post("/", authorize("admin"), validate(supplierCreate), s.create);
router.put("/:id", authorize("admin"), validate(idParam, "params"), validate(supplierUpdate), s.update);
router.delete("/:id", authorize("admin"), validate(idParam, "params"), s.remove);

export default router;

/*
GET /api/suppliers
GET /api/suppliers/<id>
POST /api/suppliers
PUT /api/suppliers/<id>
DELETE /api/suppliers/<id>
*/
