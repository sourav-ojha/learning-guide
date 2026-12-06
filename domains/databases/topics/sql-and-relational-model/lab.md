---
domain: databases
topic: sql-and-relational-model
type: lab
title: "Lab: constraints, NULL and joins"
updated: 2026-12-06
references:
  - id: pg-constraints
    title: "PostgreSQL 16 Documentation: 5.4. Constraints"
    url: https://www.postgresql.org/docs/16/ddl-constraints.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "5.4. Constraints"
    kind: official-docs
    anchors:
      - quote: "the declaration of a foreign key constraint does not automatically create an index on the referencing columns"
        supports: "Only the primary key index exists; the foreign key column has none"
  - id: pg-subquery
    title: "PostgreSQL 16 Documentation: 9.23. Subquery Expressions"
    url: https://www.postgresql.org/docs/16/functions-subquery.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "9.23.3. NOT IN"
    kind: official-docs
    anchors:
      - quote: "and at least one right-hand row yields null, the result of the NOT IN construct will be null, not true"
        supports: "NOT IN returns 0 rows because the subquery yields a NULL"
---

## Goal

See, on a real server, the five rules from the guide that cause most data bugs: constraints rejecting bad writes, NULL in comparisons, `NOT IN` with NULL, `ON` versus `WHERE` in a left join, and the missing foreign-key index. About 20 minutes.

> [!TIP]
> Before each query, write down what you expect. The surprise is the lesson; reading the answer first skips it.

## Setup

You need Docker. Start PostgreSQL 16 and open a SQL prompt:

```bash
docker run --name pg-lab -e POSTGRES_PASSWORD=lab -d postgres:16
docker exec -it pg-lab psql -U postgres
```

Paste this to create the tables and data:

```sql
CREATE TABLE customers (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE,
  referrer_id bigint REFERENCES customers (id)
);
CREATE TABLE orders (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers (id),
  status      text NOT NULL CHECK (status IN ('new', 'paid', 'shipped')),
  total_cents integer CHECK (total_cents >= 0)
);
INSERT INTO customers (email, referrer_id) VALUES
  ('ana@example.com', NULL), ('bo@example.com', 1), ('cy@example.com', NULL);
INSERT INTO orders (customer_id, status, total_cents) VALUES
  (1, 'paid', 1200), (1, 'new', NULL), (2, 'shipped', 500);
```

> [!NOTE]
> The expected output below was captured with `psql -e` on PostgreSQL 16.15 from the Ubuntu package, not from the Docker image. Prompts were added and trailing spaces trimmed. Messages match; spacing may differ slightly.

## Steps

### 1. Constraints reject bad writes

```sql
INSERT INTO orders (customer_id, status, total_cents) VALUES (99, 'paid', 100);
INSERT INTO orders (customer_id, status, total_cents) VALUES (1, 'refunded', 100);
DELETE FROM customers WHERE id = 1;
```

> [!PREDICT]
> Which of the three statements succeed? What `id` will the failing order row report?

> [!EXPECTED]
> ```text
> ERROR:  insert or update on table "orders" violates foreign key constraint "orders_customer_id_fkey"
> DETAIL:  Key (customer_id)=(99) is not present in table "customers".
> ERROR:  new row for relation "orders" violates check constraint "orders_status_check"
> DETAIL:  Failing row contains (5, 1, refunded, 100).
> ERROR:  update or delete on table "customers" violates foreign key constraint "customers_referrer_id_fkey" on table "customers"
> DETAIL:  Key (id)=(1) is still referenced from table "customers".
> ```
> All three fail. The failing row got `id` 5 because the rejected insert before it used 4: generated IDs are not reused. Also notice that the order `(1, 'new', NULL)` from the setup was accepted although `total_cents` has a CHECK.

### 2. NULL in comparisons

```sql
SELECT NULL = NULL AS eq, NULL IS NULL AS is_null, 1 <> NULL AS ne;
SELECT count(*) FROM orders WHERE total_cents <> 500;
```

> [!PREDICT]
> Three orders exist and one has 500. What does the count return?

> [!EXPECTED]
> ```text
>  eq | is_null | ne
> ----+---------+----
>     | t       |
>
>  count
> -------
>      1
> ```
> `eq` and `ne` are NULL (empty), not true or false. The order whose `total_cents` is NULL is neither equal nor unequal to 500, so `WHERE` drops it.

### 3. `NOT IN` versus `NOT EXISTS`

Both queries ask "which customers referred nobody?"

```sql
SELECT email FROM customers WHERE id NOT IN (SELECT referrer_id FROM customers);
SELECT email FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM customers r WHERE r.referrer_id = c.id);
```

> [!PREDICT]
> Only Ana (id 1) referred someone. How many rows does each query return?

> [!EXPECTED]
> ```text
>  email
> -------
> (0 rows)
>
>      email
> ----------------
>  bo@example.com
>  cy@example.com
> ```
> `referrer_id` contains NULLs, so `NOT IN` is null, not true, for every customer and returns nothing [@pg-subquery]. `NOT EXISTS` gives the right answer.

### 4. `ON` versus `WHERE` in a left join

Goal: every customer, with their paid orders if they have any.

```sql
SELECT c.email, o.status FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'paid' ORDER BY c.id;
SELECT c.email, o.status FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id WHERE o.status = 'paid' ORDER BY c.id;
```

> [!PREDICT]
> Do both queries list all three customers?

> [!EXPECTED]
> ```text
>       email      | status
> -----------------+--------
>  ana@example.com | paid
>  bo@example.com  |
>  cy@example.com  |
>
>       email      | status
> -----------------+--------
>  ana@example.com | paid
> ```
> With the filter in `WHERE`, the customers without a paid order have NULL in `o.status` after the join and are removed: the left join became an inner join.

### 5. Which indexes exist?

```sql
SELECT indexrelid::regclass AS index_name FROM pg_index WHERE indrelid = 'orders'::regclass;
```

> [!PREDICT]
> `orders` has a primary key and a foreign key. How many indexes does it have?

> [!EXPECTED]
> ```text
>  index_name
> -------------
>  orders_pkey
> ```
> Only the primary key: the foreign key column has no index [@pg-constraints]. Create one and run the query again:
> ```sql
> CREATE INDEX orders_customer_id_idx ON orders (customer_id);
> ```

## Clean up

Keep the container if you are going on to the next topic's lab, which reuses it. Otherwise:

```bash
docker rm -f pg-lab
```
