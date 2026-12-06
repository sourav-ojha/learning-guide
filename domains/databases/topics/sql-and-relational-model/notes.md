---
domain: databases
topic: sql-and-relational-model
type: notes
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
        supports: "Primary key: values both unique and not null"
      - quote: "Adding a primary key will automatically create a unique B-tree index on the column or group of columns listed in the primary key"
        supports: "Primary key and unique constraints create a unique B-tree index automatically"
      - quote: "the declaration of a foreign key constraint does not automatically create an index on the referencing columns"
        supports: "A foreign key does not index the referencing column; add the index yourself"
      - quote: "By default, two null values are not considered equal in this comparison."
        supports: "A UNIQUE constraint allows several NULLs by default; NULLS NOT DISTINCT changes that"
      - quote: "a check constraint is satisfied if the check expression evaluates to true or the null value"
        supports: "A CHECK passes when its expression is NULL; it does not reject NULL"
      - quote: "this is the default behavior if you do not specify anything"
        supports: "Foreign key default NO ACTION: deleting a referenced row raises an error"
  - id: pg-comparison
    title: "PostgreSQL 16 Documentation: 9.2. Comparison Functions and Operators"
    url: https://www.postgresql.org/docs/16/functions-comparison.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "9.2. Comparison Functions and Operators"
    kind: official-docs
    anchors:
      - quote: "For example, 7 = NULL yields null, as does 7 <> NULL ."
        supports: "= and <> with NULL yield NULL, not true or false"
  - id: pg-subquery
    title: "PostgreSQL 16 Documentation: 9.23. Subquery Expressions"
    url: https://www.postgresql.org/docs/16/functions-subquery.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "9.23.3. NOT IN"
    kind: official-docs
    anchors:
      - quote: "and at least one right-hand row yields null, the result of the NOT IN construct will be null, not true"
        supports: "NOT IN over a subquery that returns a NULL is null, not true, so it returns no rows"
  - id: pg-joins
    title: "PostgreSQL 16 Documentation: 7.2. Table Expressions"
    url: https://www.postgresql.org/docs/16/queries-table-expressions.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "7.2.1.1. Joined Tables"
    kind: official-docs
    anchors:
      - quote: "a restriction placed in the ON clause is processed before the join, while a restriction placed in the WHERE clause is processed after the join"
        supports: "LEFT JOIN: a filter in ON applies before the join, in WHERE after it, which drops the unmatched rows"
  - id: pg-sequence
    title: "PostgreSQL 16 Documentation: 9.17. Sequence Manipulation Functions"
    url: https://www.postgresql.org/docs/16/functions-sequence.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "9.17. Sequence Manipulation Functions"
    kind: official-docs
    anchors:
      - quote: "the value obtained by nextval is not reclaimed for re-use if the calling transaction later aborts"
        supports: "Generated IDs are not reused after a failed insert, so IDs have gaps"
---

## Core ideas

- A table is a set of typed columns; a row is one fact. SQL says what result you want, not how to get it.
- Constraints (`PRIMARY KEY`, `REFERENCES`, `NOT NULL`, `UNIQUE`, `CHECK`) are enforced for every writer. They are the cheapest correctness you get.
- NULL means unknown. Comparisons with it are unknown, and `WHERE` keeps only true rows.
- Outer joins and `NOT IN` are where NULL logic silently changes results.

## Key mechanisms

- **Primary key**: unique and not null, backed by a unique B-tree index [@pg-constraints]. Prefer `bigint GENERATED ALWAYS AS IDENTITY`.
- **Foreign key**: blocks inserts that point at nothing and, by default (`NO ACTION`), deletes of rows still referenced [@pg-constraints]. Options: `ON DELETE CASCADE`, `SET NULL`.
- **Three-valued logic**: `7 = NULL` and `7 <> NULL` are both NULL [@pg-comparison]. Test with `IS NULL` and `IS DISTINCT FROM`.
- **LEFT JOIN**: keeps unmatched left rows with NULLs on the right; a right-table filter in `WHERE` removes them again [@pg-joins].

## Facts worth remembering

| Fact | Detail |
|---|---|
| Foreign key index | Not created for you on the referencing column [@pg-constraints] |
| `UNIQUE` and NULL | Several NULLs allowed by default; `NULLS NOT DISTINCT` forbids that [@pg-constraints] |
| `CHECK` and NULL | A NULL result passes the check [@pg-constraints] |
| `NOT IN` and NULL | One NULL from the subquery makes the result null, so no rows [@pg-subquery] |
| Identity values | Not reused after a failed insert; gaps are normal [@pg-sequence] |

## Common misconceptions

- **"`WHERE x <> 5` returns every row that is not 5."** Rows where `x` is NULL are excluded too [@pg-comparison].
- **"A foreign key makes joins on it fast."** It adds no index on the referencing side [@pg-constraints].
- **"`CHECK (x >= 0)` means x is always set."** NULL passes; add `NOT NULL` [@pg-constraints].
- **"`NOT IN` and `NOT EXISTS` are interchangeable."** Not when the subquery can return NULL [@pg-subquery].
- **"IDs are consecutive."** Failed inserts leave gaps [@pg-sequence].

## Practical implications

- Declare `NOT NULL` unless unknown is a real state; every nullable column adds NULL cases to every query.
- Add an index with every foreign key you will join on or delete parents through.
- Write anti-joins as `NOT EXISTS`.
- Put right-table conditions of a `LEFT JOIN` in `ON`.
- Do not use an ID as a counter or for ordering business events.

## Terminology

| Term | Meaning |
|---|---|
| Primary key | Column(s) that identify a row; unique and not null |
| Foreign key | Column(s) whose values must exist in another table's key |
| Surrogate key | Generated key with no business meaning |
| Constraint | Rule the database checks on every write |
| Three-valued logic | true, false and unknown (NULL) outcomes of a condition |
| Anti-join | "Rows in A with no match in B", written with `NOT EXISTS` |
