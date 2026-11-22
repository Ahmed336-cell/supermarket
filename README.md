# Supermarket

Full-stack supermarket desk: stock, suppliers, checkout, and staff roles.

| Piece | Path | Stack |
| --- | --- | --- |
| API | `supermarket-api/` | Node.js · Express · MongoDB · Mongoose · JWT · Joi |
| Web desk | `supermarket-web/` | React · Vite · React Router |
| Desktop desk | `supermarket-desktop/` | Flutter (macOS) |
| Postman | `postman/` | Collection · env · product JSON Schema |

---

## What it does

- Staff login with JWT (`admin` / `cashier`)
- Catalog: categories, suppliers, products
- Stock search, filters, pagination, low-stock alerts, restock
- Checkout: line discounts, order discount, stock decrement
- Orders with status workflow
- Admin registers new staff

---

## Architecture

```text
┌──────────────────┐     ┌──────────────────┐
│  supermarket-web │     │ supermarket-     │
│  React (Vite)    │     │ desktop Flutter  │
│  :5173           │     │  (macOS)         │
└────────┬─────────┘     └────────┬─────────┘
         │  HTTP + Bearer JWT     │
         └───────────┬────────────┘
                     ▼
         ┌───────────────────────┐
         │   supermarket-api     │
         │   Express :4000       │
         │   Joi → controllers   │
         └───────────┬───────────┘
                     ▼
         ┌───────────────────────┐
         │  MongoDB              │
         │  supermarket DB       │
         └───────────────────────┘
```

Web uses Vite proxy (`/api` → `http://127.0.0.1:4000`). Desktop and Postman call the API directly. CORS allows local Vite origins.

---

## ERD

### Entity relationship diagram

```mermaid
erDiagram
  USER ||--o{ ORDER : places
  CATEGORY ||--o{ PRODUCT : groups
  SUPPLIER ||--o{ PRODUCT : supplies
  PRODUCT ||--o{ ORDER_ITEM : "sold as"
  ORDER ||--|{ ORDER_ITEM : contains

  USER {
    ObjectId _id PK
    string name
    string email UK
    string password
    string role "admin | cashier"
    date createdAt
    date updatedAt
  }

  CATEGORY {
    ObjectId _id PK
    string name UK
    string description
    date createdAt
    date updatedAt
  }

  SUPPLIER {
    ObjectId _id PK
    string name
    string email
    string phone
    string address
    date createdAt
    date updatedAt
  }

  PRODUCT {
    ObjectId _id PK
    string name
    string description
    number price
    number quantity
    number stock
    number discountPercentage
    ObjectId category FK
    ObjectId supplier FK
    number lowStockThreshold
    date createdAt
    date updatedAt
  }

  ORDER {
    ObjectId _id PK
    ObjectId cashier FK
    number subtotal
    number orderDiscountPercent
    number total
    string status
    date createdAt
    date updatedAt
  }

  ORDER_ITEM {
    ObjectId product FK
    string name
    number quantity
    number unitPrice
    number discountPercentage
    number lineTotal
  }
```

`ORDER_ITEM` is embedded in `ORDER` (not a separate collection).

### Relationships (quick)

| From | To | Type | Field |
| --- | --- | --- | --- |
| Product | Category | many → one | `product.category` |
| Product | Supplier | many → one | `product.supplier` |
| Order | User (cashier) | many → one | `order.cashier` |
| Order | Product | many → many (via items) | `order.items[].product` |
| Category | Product | one → many (virtual) | `category.products` |
| Supplier | Product | one → many (virtual) | `supplier.products` |

### Order status flow

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> confirmed
  pending --> cancelled
  confirmed --> shipped
  confirmed --> cancelled
  shipped --> delivered
  shipped --> cancelled
  delivered --> [*]
  cancelled --> [*]
```

### Checkout sequence

```mermaid
sequenceDiagram
  actor Cashier
  participant API
  participant Product
  participant Order

  Cashier->>API: POST /api/orders (items, discount)
  loop each line
    API->>Product: load + check stock
    API->>Product: stock -= quantity
  end
  API->>Order: create (subtotal, total, cashier)
  API-->>Cashier: order + lowStockWarnings
```

---

## Data model notes

### User

- Roles: `admin` | `cashier` (default `cashier`)
- Password hashed with bcrypt; `select: false` by default
- Email unique, lowercased

### Product

- Required: `name`, `price`, `quantity`, `stock`, `category`, `supplier`
- Optional: `description`, `discountPercentage` (0–100), `lowStockThreshold` (default 10)
- Virtual `isLowStock` when `stock <= lowStockThreshold`
- Text index on `name`

### Order

- Cashier set from JWT user
- On create: validates stock, decrements stock, snapshots line `name` / `unitPrice` / `lineTotal`
- Cashiers list only their orders; admins list all
- Update currently changes `status` only (Joi)

---

## Roles & permissions

| Action | Admin | Cashier |
| --- | --- | --- |
| Login / me / logout | ✓ | ✓ |
| Register staff | ✓ | ✗ |
| Browse categories / suppliers / products | ✓ | ✓ |
| Create / update / delete catalog | ✓ | ✗ |
| Restock product | ✓ | ✗ |
| Create order | ✓ | ✓ |
| List orders | all | own only |
| Update order status / delete order | ✓ | ✓ |

---

## API

Base: `http://127.0.0.1:4000`  
Auth header: `Authorization: Bearer <token>`  
Public: `POST /api/auth/login`, `GET /health`

### Auth

| Method | Path | Who |
| --- | --- | --- |
| POST | `/api/auth/login` | public |
| POST | `/api/auth/register` | admin |
| POST | `/api/auth/logout` | any logged in |
| GET | `/api/auth/me` | any logged in |

### Categories

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/categories` | admin, cashier |
| GET | `/api/categories/:id` | admin, cashier (+ products virtual) |
| POST / PUT / DELETE | `/api/categories` | admin |

### Suppliers

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/suppliers` | admin, cashier |
| GET | `/api/suppliers/:id` | admin, cashier (+ products virtual) |
| POST / PUT / DELETE | `/api/suppliers` | admin |

### Products

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/products` | admin, cashier |
| GET | `/api/products/:id` | admin, cashier |
| POST / PUT / DELETE | `/api/products` | admin |
| POST | `/api/products/:id/restock` | admin |

List query: `?q=milk&category=<id>&supplier=<id>&lowStock=true&page=1&limit=20`

Create body example:

```json
{
  "name": "burger",
  "description": "beef burger",
  "price": 200,
  "quantity": 10,
  "stock": 100,
  "discountPercentage": 0,
  "category": "<categoryObjectId>",
  "supplier": "<supplierObjectId>",
  "lowStockThreshold": 10
}
```

Restock body: `{ "quantity": 20 }` (integer ≥ 1)

### Orders

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/orders` | admin, cashier |
| GET | `/api/orders/:id` | admin, cashier |
| POST | `/api/orders` | admin, cashier |
| PUT | `/api/orders/:id` | admin, cashier |
| DELETE | `/api/orders/:id` | admin, cashier |

Create body:

```json
{
  "orderDiscountPercent": 5,
  "items": [
    { "product": "<productObjectId>", "quantity": 2, "discountPercent": 0 }
  ]
}
```

Update body: `{ "status": "shipped" }`  
Statuses: `pending` · `confirmed` · `shipped` · `delivered` · `cancelled`

Validation: Joi middleware (`stripUnknown`, `abortEarly: false`). Errors return:

```json
{ "message": "Validation failed", "errors": ["..."] }
```

---

## Repo layout

```text
supermarket/
├── package.json                 # API scripts + deps
├── supermarket-api/
│   ├── .env                     # PORT, MONGO_URI, JWT_*
│   └── src/
│       ├── app.js               # Express + CORS + routes
│       ├── server.js
│       ├── seed.js              # admin@shop.local
│       ├── config/db.js
│       ├── models/
│       ├── middleware/          # auth, authorize, validate, errorHandler
│       ├── validators/          # Joi schemas
│       ├── controllers/
│       ├── routes/
│       └── utils/jwt.js
├── supermarket-web/             # React desk
├── supermarket-desktop/         # Flutter macOS desk
└── postman/                     # collection, env, product.schema.json
```

---

## Setup

### Prerequisites

- Node.js 18+
- MongoDB running locally (or set `MONGO_URI`)
- For desktop: Flutter SDK with macOS desktop enabled

### 1. API

```bash
cd /path/to/supermarket
npm install

# supermarket-api/.env
# PORT=4000
# MONGO_URI=mongodb://127.0.0.1:27017/supermarket
# JWT_SECRET=<long-secret>
# JWT_EXPIRES_IN=8h

npm run seed
npm run dev
```

Health: `GET http://127.0.0.1:4000/health`

Seeded admin:

| Field | Value |
| --- | --- |
| Email | `admin@shop.local` |
| Password | `Admin123!` |
| Role | `admin` |

### 2. Web

```bash
cd supermarket-web
npm install
npm run dev
```

Open http://localhost:5173

Optional: `VITE_API_BASE=http://127.0.0.1:4000 npm run dev`

### 3. Desktop (macOS)

```bash
cd supermarket-desktop
flutter pub get
flutter run -d macos
```

Override API: `--dart-define=API_BASE=http://host:port`

### 4. Postman

1. Import `postman/Supermarket.postman_collection.json`
2. Import `postman/Supermarket.local.postman_environment.json`
3. Select **Supermarket Local**
4. Run **Auth → Login**, then Setup + Products

Product JSON Schema: `postman/product.schema.json`

---

## Clients

### Web (`supermarket-web`)

Pages: Dashboard · Checkout · Orders · Products · Categories · Suppliers · Staff (admin)

- Token in `localStorage`
- Vite proxies `/api` and `/health`

### Desktop (`supermarket-desktop`)

Same desk features for macOS.

- Token in `shared_preferences`
- Network client entitlement enabled for local API

---

## Environment variables

| Variable | Where | Default / notes |
| --- | --- | --- |
| `PORT` | API `.env` | `4000` |
| `MONGO_URI` | API `.env` | `mongodb://127.0.0.1:27017/supermarket` |
| `JWT_SECRET` | API `.env` | required |
| `JWT_EXPIRES_IN` | API `.env` | `8h` (code fallback `12h`) |
| `VITE_API_BASE` | Web | empty → same origin + proxy |
| `API_BASE` | Flutter dart-define | `http://127.0.0.1:4000` |

Do not commit real secrets. `.env` is gitignored at repo root; keep local `.env` private.

---

## Scripts (repo root)

| Script | Command |
| --- | --- |
| Dev API (nodemon) | `npm run dev` |
| Start API | `npm run start` |
| Seed admin | `npm run seed` |

---

## Typical first run

1. Start MongoDB
2. `npm install && npm run seed && npm run dev`
3. `cd supermarket-web && npm install && npm run dev`
4. Login as `admin@shop.local` / `Admin123!`
5. Create a category + supplier → create products → place an order on Checkout

---

## More docs

- API detail: [`supermarket-api/README.md`](supermarket-api/README.md)
- Web: [`supermarket-web/README.md`](supermarket-web/README.md)
- Desktop: [`supermarket-desktop/README.md`](supermarket-desktop/README.md)
- Postman: [`postman/README.md`](postman/README.md)
