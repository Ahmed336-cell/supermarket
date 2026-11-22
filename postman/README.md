# Postman

## Import

1. Postman → **Import**
2. Add:
   - `Supermarket.postman_collection.json`
   - `Supermarket.local.postman_environment.json`
3. Select environment **Supermarket Local**

## Product schema

JSON Schema: `product.schema.json`

Create body example:

```json
{
  "name": "burger",
  "description": "beef burger",
  "price": 200,
  "quantity": 10,
  "stock": 100,
  "discountPercentage": 0,
  "category": "{{categoryId}}",
  "supplier": "{{supplierId}}",
  "lowStockThreshold": 10
}
```

Required: `name`, `price`, `quantity`, `stock`, `category`, `supplier`.

## Test order

1. Start API on port 4000
2. **Auth → Login** (fills `token`)
3. **Setup → Create Category** / **Create Supplier** (or List to reuse)
4. **Products → Create Product**
