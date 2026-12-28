# Shop: concurrency, locks and indexes

How the shop keeps its numbers right when many people buy at once, and where to find each technique. The shop uses PostgreSQL. Accounts, roles and documents stay in MongoDB.

## Set it up

1. Create a database and its tables:

   ```bash
   createdb -U postgres shop
   psql -U postgres -d shop -f authen.Database/Postgres/shop_schema.sql
   ```

2. Give the application the address, for example in PowerShell:

   ```powershell
   $env:ConnectionStrings__Postgres = "Host=localhost;Database=shop;Username=postgres;Password=..."
   ```

Without this setting the rest of the application works and the shop answers that it is not available. `docker compose up` does both steps by itself, but only creates the tables when its PostgreSQL volume is new.

## Order states

```mermaid
stateDiagram-v2
  [*] --> pending: buy (stock reserved for 15 minutes)
  pending --> paying: pay
  paying --> paid: bank or card accepted
  paying --> confirmed: cash on delivery
  paying --> pending: declined, or interrupted for 2 minutes
  pending --> expired: not paid in time (stock returned)
```

Bank and card payments are simulated. A real provider is a new class that implements `IPaymentMethod`.

## Techniques

| Problem | Technique | Code |
| --- | --- | --- |
| Two customers buy the last piece | `SELECT ... FOR UPDATE` before the stock is checked. `CHECK (stock >= 0)` is the last guard | `shop_order_repo.ReserveAsync` |
| Order saved, stock not changed (or the reverse) | One transaction for stock, order and lines | `ShopDatabase.InTransactionAsync` |
| Two orders lock the same products in opposite order: deadlock | Every transaction locks the order first, then products by ascending id | `OrderRules.Normalize`, `ExpireAsync` |
| A deadlock happens anyway | PostgreSQL ends one transaction (`40P01`). It is run again, at most 3 times, after a random pause | `ShopDatabase.InTransactionAsync` |
| Waiting forever for a lock | `lock_timeout = 3s`, then "please try again" | `ShopDatabase.InTransactionAsync` |
| Double click, or a retry after a lost answer | The browser sends a key; `UNIQUE (customer_id, request_key)` allows one order per key | `shop_order_repo.CreateAsync` |
| Paying twice | The state `paying` lets one request through. A partial unique index allows one successful payment per order | `ClaimPaymentAsync`, `shop_payment_once_uq` |
| A slow payment provider blocks others | The provider is called between two short transactions, never inside one | `PaymentService` |
| A seller saves an old form and undoes a sale | Optimistic concurrency: `UPDATE ... WHERE version = @version`. Each sale raises the version | `shop_product_repo.UpdateAsync` |
| Unpaid orders keep the stock | A background worker returns it. `FOR UPDATE SKIP LOCKED` lets several instances share the work | `OrderWorker`, `ExpireAsync` |
| Import of many rows | One `INSERT ... SELECT FROM unnest(...)` instead of one statement per row | `InsertManyAsync` |

The two kinds of locking are used on purpose. Buying is pessimistic, because conflicts are normal and a customer should not have to try again. Editing a product is optimistic, because conflicts are rare and a form can stay open for minutes.

## Indexes, measured

PostgreSQL 17 on a development machine, 200,000 products, all data in memory. The times only show the proportion.

| Query | With | Without |
| --- | --- | --- |
| 13 products after the first 180,000 | Keyset (`id < @beforeId`): 7 pages read, 0.04 ms | `OFFSET 180000`: 3,560 pages read, 17 ms |
| Search `%model 12345%` | Trigram index: 2.3 ms | Sequential scan: 35 to 133 ms |
| Products of one seller | Index `(seller_id, id DESC)`: 13 pages read, 0.02 ms | not measured |

- A partial index for active products was tried and removed. PostgreSQL ignored it, because the primary key already gives the newest products first.
- Right after a mass insert, the trigram index was no faster than a scan (68 ms against 61 ms). After `VACUUM` it was. Measure after `VACUUM ANALYZE`.
- A search text of one or two characters cannot use the trigram index.

Look at a plan yourself:

```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM shop_product
WHERE is_active AND name ILIKE '%shirt%' ORDER BY id DESC LIMIT 13;
```

## See a deadlock

Open two `psql` windows on a test database with products 1 and 2, and run the steps in this order:

| Step | Window A | Window B |
| --- | --- | --- |
| 1 | `BEGIN; UPDATE shop_product SET stock = stock WHERE id = 1;` | |
| 2 | | `BEGIN; UPDATE shop_product SET stock = stock WHERE id = 2;` |
| 3 | `UPDATE shop_product SET stock = stock WHERE id = 2;` (waits) | |
| 4 | | `UPDATE shop_product SET stock = stock WHERE id = 1;` |

After about one second one window reports `deadlock detected`. Update id 1 before id 2 in both windows, and the second window simply waits. End with `ROLLBACK;` in both.

## Tests

`authen.tests/ShopDatabaseTests.cs` runs these cases against a real PostgreSQL: 50 customers for 10 pieces, the same click ten times, orders in opposite order, a forced deadlock, ten payments at once, and four workers at once.

The tests delete all shop data, so they only accept a database named `shop_test`:

```powershell
$env:SHOP_TEST_DB = "Host=localhost;Database=shop_test;Username=postgres;Password=..."
dotnet test authen.tests
```

Without `SHOP_TEST_DB` they are skipped.
