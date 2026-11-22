import Joi from "joi";

const email = Joi.string().email({ tlds: { allow: false } });

export const objectId = Joi.string().hex().length(24).messages({
  "string.hex": "invalid id",
  "string.length": "invalid id",
});

export const idParam = Joi.object({
  id: objectId.required(),
});

export const registerBody = Joi.object({
  name: Joi.string().trim().min(1).required(),
  email: email.required(),
  password: Joi.string().min(8).required(),
  role: Joi.string().valid("admin", "cashier").default("cashier"),
});

export const loginBody = Joi.object({
  email: email.required(),
  password: Joi.string().required(),
});

export const categoryCreate = Joi.object({
  name: Joi.string().trim().min(1).required(),
  description: Joi.string().trim().allow("").default(""),
});

export const categoryUpdate = Joi.object({
  name: Joi.string().trim().min(1),
  description: Joi.string().trim().allow(""),
}).min(1);

export const supplierCreate = Joi.object({
  name: Joi.string().trim().min(1).required(),
  email: email.allow("").default(""),
  phone: Joi.string().trim().allow("").default(""),
  address: Joi.string().trim().allow("").default(""),
});

export const supplierUpdate = Joi.object({
  name: Joi.string().trim().min(1),
  email: email.allow(""),
  phone: Joi.string().trim().allow(""),
  address: Joi.string().trim().allow(""),
}).min(1);

export const productCreate = Joi.object({
  name: Joi.string().trim().min(1).required(),
  description: Joi.string().trim().allow("").default(""),
  price: Joi.number().min(0).required(),
  quantity: Joi.number().min(0).required(),
  stock: Joi.number().min(0).required(),
  discountPercentage: Joi.number().min(0).max(100).default(0),
  category: objectId.required(),
  supplier: objectId.required(),
  lowStockThreshold: Joi.number().min(0).default(10),
});

export const productUpdate = Joi.object({
  name: Joi.string().trim().min(1),
  description: Joi.string().trim().allow(""),
  price: Joi.number().min(0),
  quantity: Joi.number().min(0),
  stock: Joi.number().min(0),
  discountPercentage: Joi.number().min(0).max(100),
  category: objectId,
  supplier: objectId,
  lowStockThreshold: Joi.number().min(0),
}).min(1);

export const restockBody = Joi.object({
  quantity: Joi.number().integer().min(1).required(),
});

export const orderCreate = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        product: objectId.required(),
        quantity: Joi.number().integer().min(1).required(),
        discountPercent: Joi.number().min(0).max(100),
      })
    )
    .min(1)
    .required(),
  orderDiscountPercent: Joi.number().min(0).max(100).default(0),
});

export const orderUpdate = Joi.object({
  status: Joi.string()
    .valid("pending", "confirmed", "shipped", "delivered", "cancelled")
    .required(),
});
