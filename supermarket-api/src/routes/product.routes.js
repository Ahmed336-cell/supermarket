import { Router } from "express";
import * as p from "../controllers/productController.js";
import { auth } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { productCreate, productUpdate, restockBody, idParam } from "../validators/index.js";

const router = Router();
router.use(auth);

router.get("/", p.list);
router.get("/:id", validate(idParam, "params"), p.getProduct);
router.post("/", authorize("admin"), validate(productCreate), p.create);
router.put("/:id", authorize("admin"), validate(idParam, "params"), validate(productUpdate), p.update);
router.delete("/:id", authorize("admin"), validate(idParam, "params"), p.remove);
router.post("/:id/restock", authorize("admin"), validate(idParam, "params"), validate(restockBody), p.restock);

export default router;

/*
GET /api/products?q=milk&page=1&limit=10
GET /api/products?category=<id>&lowStock=true
GET /api/products/<id>
POST /api/products
PUT /api/products/<id>
DELETE /api/products/<id>
POST /api/products/<id>/restock
*/
