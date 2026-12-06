---
domain: databases
topic: sql-and-relational-model
type: guide
title: SQL and the relational model in practice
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
      - quote: "This requires that the values be both unique and not null."
        supports: "A primary key requires values that are both unique and not null"
      - quote: "Adding a primary key will automatically create a unique B-tree index on the column or group of columns listed in the primary key"
        supports: "A primary key or unique constraint automatically creates a unique B-tree index"
      - quote: "the declaration of a foreign key constraint does not automatically create an index on the referencing columns"
        supports: "Declaring a foreign key does not create an index on the referencing column; you add it yourself"
      - quote: "By default, two null values are not considered equal in this comparison."
        supports: "UNIQUE rejects a second row with the same value; several NULLs are allowed by default; NULLS NOT DISTINCT changes that"
      - quote: "a check constraint is satisfied if the check expression evaluates to true or the null value"
        supports: "A CHECK constraint passes when its expression is NULL, so it does not reject NULL values; add NOT NULL"
      - quote: "this is the default behavior if you do not specify anything"
        supports: "For the delete, the default NO ACTION raises an error"
      - quote: "will require a scan of the referencing table for rows matching the old value"
        supports: "Each delete of a referenced customer must scan the referencing orders table to check for references"
  - id: pg-comparison
    title: "PostgreSQL 16 Documentation: 9.2. Comparison Functions and Operators"
    url: https://www.postgresql.org/docs/16/functions-comparison.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "9.2. Comparison Functions and Operators"
    kind: official-docs
    anchors:
      - quote: "For example, 7 = NULL yields null, as does 7 <> NULL ."
        supports: "Comparing anything with NULL using = or <> yields NULL, not true or false"
      - quote: "Do not write expression = NULL because NULL is not"
        supports: "Do not write = NULL; use IS NULL or IS DISTINCT FROM"
  - id: pg-subquery
    title: "PostgreSQL 16 Documentation: 9.23. Subquery Expressions"
    url: https://www.postgresql.org/docs/16/functions-subquery.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "9.23.3. NOT IN"
    kind: official-docs
    anchors:
      - quote: "and at least one right-hand row yields null, the result of the NOT IN construct will be null, not true"
        supports: "NOT IN returns no rows when the subquery yields a NULL, because the result is null, not true"
  - id: pg-joins
    title: "PostgreSQL 16 Documentation: 7.2. Table Expressions"
    url: https://www.postgresql.org/docs/16/queries-table-expressions.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "7.2.1.1. Joined Tables"
    kind: official-docs
    anchors:
      - quote: "a restriction placed in the ON clause is processed before the join, while a restriction placed in the WHERE clause is processed after the join"
        supports: "A LEFT JOIN condition in ON is applied before the join; in WHERE it is applied after and removes the null-extended rows"
      - quote: "a joined row is added with null values in columns of T2"
        supports: "A LEFT JOIN keeps unmatched left rows and fills the right side with NULL"
      - quote: "otherwise (i.e., if the result is false or null) it is discarded"
        supports: "WHERE keeps only rows where the condition is true; rows where it is null are discarded"
  - id: pg-ddl-default
    title: "PostgreSQL 16 Documentation: 5.2. Default Values"
    url: https://www.postgresql.org/docs/16/ddl-default.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "5.2. Default Values"
    kind: official-docs
    anchors:
      - quote: "If no default value is declared explicitly, the default value is the null value."
        supports: "A column without a declared default defaults to NULL"
  - id: pg-sequence
    title: "PostgreSQL 16 Documentation: 9.17. Sequence Manipulation Functions"
    url: https://www.postgresql.org/docs/16/functions-sequence.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "9.17. Sequence Manipulation Functions"
    kind: official-docs
    anchors:
      - quote: "the value obtained by nextval is not reclaimed for re-use if the calling transaction later aborts"
        supports: "Identity and sequence values are not reused after a failed insert, so IDs have gaps"
---

## Why it matters

A relational database stores data as tables of rows, and SQL describes the result you want rather than the steps to get it. The part that matters in a job is not syntax: it is that the database can enforce correctness (keys and constraints) and that SQL has rules about missing values and joins that silently return the wrong rows. Most data bugs in application code come from those rules, not from typos. Everything here is PostgreSQL 16; other engines differ in details.

## The 80/20

- **Constraints are the cheapest correctness you can buy.** A primary key, a foreign key, `NOT NULL`, `UNIQUE` and `CHECK` are enforced on every write, by every client, including the script someone runs at 2 a.m. Application validation is not.
- **NULL means "unknown", not "empty".** Any `=` or `<>` comparison with NULL yields NULL, and `WHERE` keeps only rows where the condition is true, so rows with NULL disappear from both `x = 5` and `x <> 5` [@pg-comparison] [@pg-joins].
- **`NOT IN` with a subquery that can return NULL returns nothing** [@pg-subquery]. Use `NOT EXISTS`.
- **In a `LEFT JOIN`, a filter on the right table belongs in `ON`, not `WHERE`.** In `WHERE` it turns the outer join into an inner join [@pg-joins].
- **A foreign key does not index the referencing column** [@pg-constraints]. Add the index yourself.

Defer: window functions, recursive queries, normal forms by name, and schema design for analytics.

## How it works

### Tables, keys and constraints

A table has a fixed set of typed columns. A row is one fact, for example one order. A **primary key** identifies a row; PostgreSQL requires its values to be both unique and not null and builds a unique B-tree index to enforce that [@pg-constraints]. Prefer a meaningless surrogate key (`bigint GENERATED ALWAYS AS IDENTITY`) over a business value such as an email, which changes.

Constraints, in the order you will reach for them:

| Constraint | Rejects | Note |
|---|---|---|
| `NOT NULL` | missing value | A column with no declared default defaults to NULL [@pg-ddl-default] |
| `UNIQUE` | a second row with the same value | Several NULLs are allowed by default; `NULLS NOT DISTINCT` changes that [@pg-constraints] |
| `CHECK (expr)` | a row where `expr` is false | Passes when `expr` is NULL, so pair it with `NOT NULL` [@pg-constraints] |
| `REFERENCES` (foreign key) | a value with no matching row in the other table | Also blocks deleting a row that is still referenced |

### Foreign keys

`orders.customer_id REFERENCES customers (id)` means every order points at an existing customer. Two writes are checked: inserting an order with an unknown customer, and deleting a customer who still has orders. For the delete, the default (`NO ACTION`) raises an error [@pg-constraints]. You can choose `ON DELETE CASCADE` (delete the orders too) or `SET NULL` instead; choose it per relationship, because cascade turns one `DELETE` into many.

The referencing column is not indexed automatically [@pg-constraints]. Without an index, "all orders of customer 42" scans the whole `orders` table, and each delete of a customer must also scan it to check for references [@pg-constraints].

### NULL and three-valued logic

SQL conditions have three outcomes: true, false and unknown (NULL). `7 = NULL` and `7 <> NULL` both yield NULL [@pg-comparison], and `WHERE` discards anything that is not true [@pg-joins]. Consequences:

- `WHERE total_cents <> 500` skips rows whose `total_cents` is NULL.
- `WHERE x = NULL` never matches. Write `x IS NULL`; to compare two columns that may both be NULL, use `a IS NOT DISTINCT FROM b` [@pg-comparison].
- `x NOT IN (subquery)` is NULL, not true, as soon as the subquery returns a NULL for a non-matching value, so the whole query returns no rows [@pg-subquery]. `NOT EXISTS` only asks whether a matching row exists, so a NULL in the other table cannot make it unknown; the lab shows the difference.

### Joins

An inner join keeps pairs of rows where the join condition is true. A `LEFT JOIN` also keeps every left row with no match and fills the right side with NULL [@pg-joins]. That is why the placement of a filter matters: a condition in `ON` is applied before the join, a condition in `WHERE` after it [@pg-joins]. After the join, the unmatched rows have NULL in the right-hand columns, so `WHERE o.status = 'paid'` removes them, and the result is the same as an inner join.

## Practical examples

Choose `NOT EXISTS` over `NOT IN` for "rows with no match":

```sql
-- customers nobody was referred by
SELECT email FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM customers r WHERE r.referrer_id = c.id);
```

Index a foreign key when you add it:

```sql
CREATE INDEX orders_customer_id_idx ON orders (customer_id);
```

Make a CHECK mean what you think:

```sql
total_cents integer NOT NULL CHECK (total_cents >= 0)
```

Expect gaps in generated IDs. A failed insert still consumes the next value, which is not reused [@pg-sequence], so `id` is not a row count and not a sequence of business events.

## Lab

About 20 minutes. Start PostgreSQL 16 and open a SQL prompt:

```bash
docker run --name pg-lab -e POSTGRES_PASSWORD=lab -d postgres:16
docker exec -it pg-lab psql -U postgres
```

Create the tables and data:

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

Run each step and predict the result before you press Enter. The output below was captured with `psql -e` on PostgreSQL 16.15 from the Ubuntu package, not from the Docker image; prompts were added and trailing spaces trimmed for readability.

**1. Constraints reject bad writes.**

```text
postgres=# INSERT INTO orders (customer_id, status, total_cents) VALUES (99, 'paid', 100);
ERROR:  insert or update on table "orders" violates foreign key constraint "orders_customer_id_fkey"
DETAIL:  Key (customer_id)=(99) is not present in table "customers".
postgres=# INSERT INTO orders (customer_id, status, total_cents) VALUES (1, 'refunded', 100);
ERROR:  new row for relation "orders" violates check constraint "orders_status_check"
DETAIL:  Failing row contains (5, 1, refunded, 100).
postgres=# DELETE FROM customers WHERE id = 1;
ERROR:  update or delete on table "customers" violates foreign key constraint "customers_referrer_id_fkey" on table "customers"
DETAIL:  Key (id)=(1) is still referenced from table "customers".
```

Notice the failing row got `id` 5: the rejected insert before it used 4. And the order `(1, 'new', NULL)` was accepted although `total_cents` has a CHECK.

**2. NULL comparisons.**

```text
postgres=# SELECT NULL = NULL AS eq, NULL IS NULL AS is_null, 1 <> NULL AS ne;
 eq | is_null | ne
----+---------+----
    | t       |
postgres=# SELECT count(*) FROM orders WHERE total_cents <> 500;
 count
-------
     1
```

Three orders exist, one has 500, yet only one row counts: the NULL row is neither equal nor unequal.

**3. `NOT IN` versus `NOT EXISTS`.**

```text
postgres=# SELECT email FROM customers WHERE id NOT IN (SELECT referrer_id FROM customers);
 email
-------
(0 rows)
postgres=# SELECT email FROM customers c
           WHERE NOT EXISTS (SELECT 1 FROM customers r WHERE r.referrer_id = c.id);
     email
----------------
 bo@example.com
 cy@example.com
```

**4. `ON` versus `WHERE` in a `LEFT JOIN`.**

```text
postgres=# SELECT c.email, o.status FROM customers c
           LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'paid' ORDER BY c.id;
      email      | status
-----------------+--------
 ana@example.com | paid
 bo@example.com  |
 cy@example.com  |
postgres=# SELECT c.email, o.status FROM customers c
           LEFT JOIN orders o ON o.customer_id = c.id WHERE o.status = 'paid' ORDER BY c.id;
      email      | status
-----------------+--------
 ana@example.com | paid
```

**5. Which indexes exist?**

```text
postgres=# SELECT indexrelid::regclass AS index_name FROM pg_index WHERE indrelid = 'orders'::regclass;
 index_name
-------------
 orders_pkey
```

Only the primary key. Create `orders_customer_id_idx` from the practical examples and run the query again. Clean up with `docker rm -f pg-lab`.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| "Customers without X" query returns nothing | `NOT IN` against a column that contains NULL [@pg-subquery] | `SELECT count(*) FROM t WHERE col IS NULL` on the subquery's column |
| Report misses rows, totals too low | `<>` or `=` filter on a nullable column [@pg-comparison] | Count the NULLs in that column |
| Left join "loses" the rows it was meant to keep | Right-table filter in `WHERE` [@pg-joins] | Move the filter into `ON` and compare counts |
| Duplicate rows despite a `UNIQUE` constraint | One of the constrained columns is NULL [@pg-constraints] | Look for NULLs in the unique columns |
| Deleting a parent row is slow or locks for long | Unindexed foreign key column on the child [@pg-constraints] | List indexes on the child table |
| `ERROR: ... violates foreign key constraint` on delete | Child rows still reference the row | Decide: delete children first, `ON DELETE CASCADE`, or keep the row |

## Trade-offs

- **Constraints in the database or in the application?** Both. Application checks give good error messages; database constraints are the only ones every writer obeys. The cost is a check on each write, usually small next to the bug it prevents.
- **`ON DELETE CASCADE` or `NO ACTION`?** Cascade suits parts of a whole (order lines of an order). For independent things (a customer and their invoices) keep the default so a delete must be explicit.
- **Nullable column or `NOT NULL` with a default?** Every nullable column adds the three-valued logic above to every query that touches it. Make columns `NOT NULL` unless "unknown" is a real state.
- **Surrogate or natural key?** A surrogate key never changes and keeps foreign keys small; keep the natural key unique with a `UNIQUE` constraint.

## Troubleshooting

When a query returns the wrong number of rows:

1. Remove `WHERE` conditions one at a time and watch the count. The one that changes it unexpectedly is usually on a nullable column.
2. For each column in a filter or join, run `SELECT count(*) FILTER (WHERE col IS NULL) FROM t`.
3. For a left join, check whether any right-table condition is in `WHERE`.
4. In `psql`, `\d table` lists columns, nullability, indexes and foreign keys in one view.

## Related topics

- [How a PostgreSQL server is organised](topic:postgres-architecture): where these tables live and what a connection is.
- [Transactions and what ACID means here](topic:transactions-and-acid): the "C" is enforced by the constraints above.
- [B-tree indexes](topic:indexes-btree): why the foreign-key index matters and how to choose columns.
- [Reading EXPLAIN](topic:explain-and-query-plans): how to see whether an index is used.
