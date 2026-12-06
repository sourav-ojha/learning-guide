---
domain: databases
topic: transactions-and-acid
type: lab
title: "Lab: rollback, aborted transactions, savepoints and an idle transaction"
updated: 2026-12-06
references:
  - id: pg-tx-tutorial
    title: "PostgreSQL 16 Documentation: 3.4. Transactions"
    url: https://www.postgresql.org/docs/16/tutorial-transactions.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "3.4. Transactions"
    kind: official-docs
    anchors:
      - quote: "ROLLBACK TO is the only way to regain control of a transaction block that was put in aborted state by the system due to an error"
        supports: "After an error only ROLLBACK or ROLLBACK TO a savepoint regains control"
  - id: pg-ddl-wiki
    title: "PostgreSQL wiki: Transactional DDL in PostgreSQL: A Competitive Analysis"
    url: https://wiki.postgresql.org/wiki/Transactional_DDL_in_PostgreSQL:_A_Competitive_Analysis
    org: PostgreSQL wiki contributors
    accessed: 2026-12-06
    section: "Transactional DDL"
    kind: other
    anchors:
      - quote: "If you put all such changes into a transaction block, you can make sure they all apply atomically or not at all."
        supports: "Schema changes in a transaction apply atomically"
  - id: pg-runtime-client
    title: "PostgreSQL 16 Documentation: 20.11. Client Connection Defaults"
    url: https://www.postgresql.org/docs/16/runtime-config-client.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "20.11.1. Statement Behavior"
    kind: official-docs
    volatility: slow
    anchors:
      - quote: "Terminate any session that has been idle (that is, waiting for a client query) within an open transaction for longer than the specified amount of time."
        supports: "idle_in_transaction_session_timeout terminates sessions idle in an open transaction"
      - quote: "A value of zero (the default) disables the timeout."
        supports: "The timeout is disabled by default"
      - quote: "Abort any statement that waits longer than the specified amount of time while attempting to acquire a lock on a table, index, row, or other database object."
        supports: "lock_timeout aborts statements that wait too long for a lock"
  - id: pg-explicit-locking
    title: "PostgreSQL 16 Documentation: 13.3. Explicit Locking"
    url: https://www.postgresql.org/docs/16/explicit-locking.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "13.3. Explicit Locking"
    kind: official-docs
    anchors:
      - quote: "Once acquired, a lock is normally held until the end of the transaction."
        supports: "Locks are held until the transaction ends"
---

## Goal

Watch a transaction roll back, abort on an error, recover through a savepoint, and hold a row while it sits idle. About 25 minutes. You need two terminals for step 6.

> [!TIP]
> Predict before you run each step. A wrong prediction is the lesson.

## Setup

Reuse the `pg-lab` container from the earlier labs, or start one:

```bash
docker run --name pg-lab -e POSTGRES_PASSWORD=lab -d postgres:16
docker exec -it pg-lab psql -U postgres
```

Create a small bank:

```sql
CREATE TABLE accounts (
  id      int PRIMARY KEY,
  owner   text NOT NULL,
  balance integer NOT NULL CHECK (balance >= 0)
);
INSERT INTO accounts VALUES (1, 'alice', 500), (2, 'bob', 100);
```

> [!NOTE]
> Expected output was captured on PostgreSQL 16.15 from the Ubuntu package, not the Docker image, using `psql -e`. Process IDs and tuple positions will differ on your machine.

## Steps

### 1. Roll back a transaction

```sql
BEGIN;
UPDATE accounts SET balance = balance - 200 WHERE id = 1;
SELECT id, balance FROM accounts ORDER BY id;
ROLLBACK;
SELECT id, balance FROM accounts ORDER BY id;
```

> [!PREDICT]
> What does Alice's balance show before the `ROLLBACK`, and after it?

> [!EXPECTED]
> ```text
>  id | balance
> ----+---------
>   1 |     300
>   2 |     100
>
>  id | balance
> ----+---------
>   1 |     500
>   2 |     100
> ```
> Your own transaction sees its change; after `ROLLBACK` it is as if it never happened.

### 2. An error aborts the transaction

```sql
BEGIN;
UPDATE accounts SET balance = balance - 200 WHERE id = 1;
UPDATE accounts SET balance = balance - 200 WHERE id = 2;
SELECT id, balance FROM accounts ORDER BY id;
COMMIT;
SELECT id, balance FROM accounts ORDER BY id;
```

> [!PREDICT]
> Bob has 100. What happens to the second `UPDATE`, to the `SELECT` after it, and to Alice's change?

> [!EXPECTED]
> ```text
> ERROR:  new row for relation "accounts" violates check constraint "accounts_balance_check"
> DETAIL:  Failing row contains (2, bob, -100).
> ERROR:  current transaction is aborted, commands ignored until end of transaction block
> ROLLBACK
>
>  id | balance
> ----+---------
>   1 |     500
>   2 |     100
> ```
> The failed statement aborted the block, so the `SELECT` was refused, and `COMMIT` actually performed a rollback (the `ROLLBACK` tag). Alice's valid debit is gone too: nothing partial survives [@pg-tx-tutorial].

> [!WARNING]
> Catching the constraint error in application code and continuing on the same connection fails the same way. Roll back, or use a savepoint (next step).

### 3. A savepoint lets you continue

```sql
BEGIN;
INSERT INTO accounts VALUES (3, 'cy', 50);
SAVEPOINT before_risky;
UPDATE accounts SET balance = balance - 999 WHERE id = 1;
ROLLBACK TO before_risky;
UPDATE accounts SET balance = balance - 10 WHERE id = 1;
COMMIT;
SELECT id, balance FROM accounts ORDER BY id;
```

> [!PREDICT]
> The big `UPDATE` fails. Which of the three changes survive the `COMMIT`?

> [!EXPECTED]
> ```text
> ERROR:  new row for relation "accounts" violates check constraint "accounts_balance_check"
> DETAIL:  Failing row contains (1, alice, -499).
> ROLLBACK
> COMMIT
>
>  id | balance
> ----+---------
>   1 |     490
>   2 |     100
>   3 |      50
> ```
> The insert (before the savepoint) and the small debit (after it) survive; only the failed update was discarded.

### 4. Schema changes roll back too

```sql
BEGIN;
CREATE TABLE scratch (x int);
INSERT INTO scratch VALUES (1);
ROLLBACK;
SELECT * FROM scratch;
```

> [!EXPECTED]
> ```text
> ERROR:  relation "scratch" does not exist
> ```
> The table was created inside the transaction and vanished with it [@pg-ddl-wiki].

### 5. Defaults worth knowing

```sql
SHOW synchronous_commit;
SHOW idle_in_transaction_session_timeout;
SHOW default_transaction_isolation;
```

> [!EXPECTED]
> ```text
>  synchronous_commit
> --------------------
>  on
>
>  idle_in_transaction_session_timeout
> -------------------------------------
>  0
>
>  default_transaction_isolation
> -------------------------------
>  read committed
> ```
> Commits are durable by default, there is no idle timeout (zero disables it [@pg-runtime-client]), and the default level is Read Committed.

### 6. A transaction left open

Two terminals, both running `psql` against the same database. In **terminal A**:

```sql
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
SET idle_in_transaction_session_timeout = '30s';
```

Leave A alone. In **terminal B**, within the 30 seconds:

```sql
SET lock_timeout = '2s';
UPDATE accounts SET balance = balance + 1 WHERE id = 1;
SELECT state, now() - xact_start > interval '1 second' AS open_over_1s, left(query, 40) AS last_query
FROM pg_stat_activity
WHERE backend_type = 'client backend' AND pid <> pg_backend_pid();
```

> [!PREDICT]
> B wants the row A has changed, and `lock_timeout` aborts a statement that waits too long for a lock [@pg-runtime-client]. Does B's `UPDATE` wait forever, fail, or succeed? What state does A show?

> [!EXPECTED]
> ```text
> ERROR:  canceling statement due to lock timeout
> CONTEXT:  while updating tuple (0,7) in relation "accounts"
>
>         state        | open_over_1s |                last_query
> ---------------------+--------------+------------------------------------------
>  idle in transaction | t            | SET idle_in_transaction_session_timeout
> ```
> A is `idle in transaction` and its row lock blocks B. A lock is held until its transaction ends [@pg-explicit-locking], so without `lock_timeout` B would keep waiting.

Now wait until the 30 seconds pass, then in B run `SELECT id, balance FROM accounts WHERE id = 1;` and in A run `SELECT 1;`.

> [!EXPECTED]
> B sees Alice's balance as 500: A's debit was never committed. A is told:
> ```text
> FATAL:  terminating connection due to idle-in-transaction timeout
> ```
> The capture used a 6-second timeout. The server ended A's session and rolled its transaction back [@pg-runtime-client].

## Clean up

If you are going on to another lab, keep the container. Otherwise:

```sql
DROP TABLE accounts;
```

and `docker rm -f pg-lab` when you are done with all labs.
