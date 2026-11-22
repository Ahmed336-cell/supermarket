import { Router } from "express";
import * as o from "../controllers/orderController.js";
import { auth } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { orderCreate, orderUpdate, idParam } from "../validators/index.js";

const router = Router();
router.use(auth, authorize("admin", "cashier"));
router.get("/", o.list);
router.get("/:id", validate(idParam, "params"), o.getOne);
router.post("/", validate(orderCreate), o.create);
router.put("/:id", validate(idParam, "params"), validate(orderUpdate), o.update);
router.delete("/:id", validate(idParam, "params"), o.remove);
export default router;

/*
GET /api/orders
GET /api/orders/<id>
POST /api/orders
PUT /api/orders/<id>
DELETE /api/orders/<id>
*/
