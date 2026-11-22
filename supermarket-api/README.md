# Supermarket Management API

REST API for daily supermarket operations: staff login, product catalog, suppliers, stock, and sales.

Built with **Node.js**, **Express**, **MongoDB**, and **Mongoose**. Auth uses **JWT**. Request bodies are validated with **Joi**.

## Roles

| Role | Can do |
| --- | --- |
| **Admin** | Create staff, manage categories / suppliers / products, restock, view all orders |
| **Cashier** | Log in, browse catalog, create and view own sales |

First admin is created with `npm run seed`. After that, only an admin can register new users.

## Features

- Email + password login, JWT in `Authorization: Bearer <token>`
- Role checks on every protected route (`auth` + `authorize`)
- CRUD for categories, suppliers, products, and orders
- Product search, category/supplier filter, pagination, low-stock filter
- Restock endpoint (`POST /api/products/:id/restock`)
- Sales: line discounts, order discount, stock decrement, low-stock warnings
- Two-way Mongoose relations: `GET /api/categories/:id` and `GET /api/suppliers/:id` return related products
- Joi validation before controllers; Mongoose validators as a second guard

## Stack

Express · MongoDB · Mongoose (ODM) · JWT · bcrypt · Joi · CORS

## Run

From `/Users/ahmedmaher/Backend/supermarket`:

```bash
npm install
# set MONGO_URI, JWT_SECRET, PORT in supermarket-api/.env
npm run seed
npm run dev
```

Health check: `GET http://localhost:4000/health`

## Endpoints

All `/api/*` routes except `POST /api/auth/login` need a Bearer token.

### Auth

| Method | Path | Who |
| --- | --- | --- |
| POST | `/api/auth/login` | public |
| POST | `/api/auth/register` | admin |
| POST | `/api/auth/logout` | logged in |
| GET | `/api/auth/me` | logged in |

### Catalog

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/categories` `/api/categories/:id` | admin, cashier |
| POST PUT DELETE | `/api/categories` | admin |
| GET | `/api/suppliers` `/api/suppliers/:id` | admin, cashier |
| POST PUT DELETE | `/api/suppliers` | admin |
| GET | `/api/products` `/api/products/:id` | admin, cashier |
| POST PUT DELETE | `/api/products` | admin |
| POST | `/api/products/:id/restock` | admin |

Product list query: `?q=milk&category=<id>&supplier=<id>&lowStock=true&page=1&limit=10`

### Sales

| Method | Path | Who |
| --- | --- | --- |
| GET POST | `/api/orders` | admin, cashier |
| GET PUT DELETE | `/api/orders/:id` | admin, cashier |

Create order body:

```json
{
  "orderDiscountPercent": 5,
  "items": [{ "product": "<id>", "quantity": 2, "discountPercent": 0 }]
}
```

Update order body: `{ "status": "shipped" }`  
(`pending` · `confirmed` · `shipped` · `delivered` · `cancelled`)

## Layout

```
supermarket-api/src/
  app.js, server.js, seed.js
  config/          Mongo connection
  models/          User, Category, Supplier, Product, Order
  middleware/      auth, authorize, validate (Joi), errorHandler
  validators/      Joi schemas
  controllers/
  routes/
  utils/           JWT sign
```
