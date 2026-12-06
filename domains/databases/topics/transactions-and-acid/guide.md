---
domain: databases
topic: transactions-and-acid
type: guide
title: "Transactions and what ACID means here"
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
      - quote: "it bundles multiple steps into a single, all-or-nothing operation"
        supports: "A transaction is all-or-nothing"
      - quote: "The updates made so far by an open transaction are invisible to other transactions until the transaction completes"
        supports: "Other transactions cannot see the intermediate state"
      - quote: "ROLLBACK TO is the only way to regain control of a transaction block that was put in aborted state by the system due to an error"
        supports: "After an error only ROLLBACK or ROLLBACK TO a savepoint regains control"
      - quote: "After rolling back to a savepoint, it continues to be defined, so you can roll back to it several times."
        supports: "Savepoint stays defined after ROLLBACK TO; earlier changes are kept"
      - quote: "it can be released, so the system can free some resources"
        supports: "RELEASE SAVEPOINT frees resources"
      - quote: "Some client libraries issue BEGIN and COMMIT commands automatically"
        supports: "Client libraries may open transactions for you"
      - quote: "A transactional database guarantees that all the updates made by a transaction are logged in permanent storage"
        supports: "Durability: changes are logged to permanent storage before the transaction is reported complete"
      - quote: "If you do not issue a BEGIN command, then each individual statement has an implicit BEGIN"
        supports: "Without BEGIN each statement is its own transaction"
  - id: pg-begin
    title: "PostgreSQL 16 Documentation: BEGIN"
    url: https://www.postgresql.org/docs/16/sql-begin.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "BEGIN"
    kind: official-docs
    anchors:
      - quote: "each statement is executed in its own transaction and a commit is implicitly performed at the end of the statement"
        supports: "Autocommit: one transaction per statement"
      - quote: "Statements are executed more quickly in a transaction block, because transaction start/commit requires significant CPU and disk activity."
        supports: "A transaction block is faster than separate statements"
  - id: pg-commit
    title: "PostgreSQL 16 Documentation: COMMIT"
    url: https://www.postgresql.org/docs/16/sql-commit.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "COMMIT"
    kind: official-docs
    anchors:
      - quote: "All changes made by the transaction become visible to others and are guaranteed to be durable if a crash occurs."
        supports: "COMMIT makes changes visible and durable"
  - id: pg-savepoint
    title: "PostgreSQL 16 Documentation: SAVEPOINT"
    url: https://www.postgresql.org/docs/16/sql-savepoint.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "SAVEPOINT"
    kind: official-docs
    anchors:
      - quote: "A savepoint is a special mark inside a transaction that allows all commands that are executed after it was established to be rolled back"
        supports: "A savepoint marks a point to return to inside a transaction"
      - quote: "Savepoints can only be established when inside a transaction block."
        supports: "Savepoints exist only inside a transaction block"
  - id: pg-rollback-to
    title: "PostgreSQL 16 Documentation: ROLLBACK TO SAVEPOINT"
    url: https://www.postgresql.org/docs/16/sql-rollback-to.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "ROLLBACK TO SAVEPOINT"
    kind: official-docs
    anchors:
      - quote: "ROLLBACK TO SAVEPOINT implicitly destroys all savepoints that were established after the named savepoint."
        supports: "Rolling back to a savepoint destroys later savepoints"
  - id: pg-iso
    title: "PostgreSQL 16 Documentation: 13.2. Transaction Isolation"
    url: https://www.postgresql.org/docs/16/transaction-iso.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "13.2. Transaction Isolation"
    kind: official-docs
    anchors:
      - quote: "Read Committed is the default isolation level in PostgreSQL ."
        supports: "Default isolation level is Read Committed"
      - quote: "Read Uncommitted mode behaves like Read Committed."
        supports: "Read Uncommitted behaves like Read Committed"
      - quote: "applications must not depend on results read during a transaction that later aborted; instead, they should retry the transaction until it succeeds"
        supports: "Applications should retry aborted transactions"
  - id: pg-async-commit
    title: "PostgreSQL 16 Documentation: 30.4. Asynchronous Commit"
    url: https://www.postgresql.org/docs/16/wal-async-commit.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "30.4. Asynchronous Commit"
    kind: official-docs
    anchors:
      - quote: "the server waits for the transaction's WAL records to be flushed to permanent storage before returning a success indication to the client"
        supports: "By default a commit waits for the WAL flush"
      - quote: "Asynchronous commit introduces the risk of data loss."
        supports: "synchronous_commit off risks losing recent transactions"
      - quote: "The actual maximum duration of the risk window is three times wal_writer_delay"
        supports: "Loss window is at most three times wal_writer_delay"
      - quote: "The risk that is taken by using asynchronous commit is of data loss, not data corruption."
        supports: "Async commit loses transactions but does not corrupt"
      - quote: "The user can select the commit mode of each transaction"
        supports: "Commit mode can be chosen per transaction"
      - quote: "in many scenarios, such as event logging, there is no need for a strong guarantee of this kind"
        supports: "Event logging can tolerate async commit"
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
      - quote: "an open transaction prevents vacuuming away recently-dead tuples that may be visible only to this transaction"
        supports: "Open transactions keep vacuum from removing dead rows"
      - quote: "Be wary of enforcing this timeout on connections made through connection-pooling software or other middleware"
        supports: "Poolers may not react well to the timeout"
      - quote: "Abort any statement that waits longer than the specified amount of time while attempting to acquire a lock on a table, index, row, or other database object."
        supports: "lock_timeout aborts statements that wait too long for a lock"
  - id: pg-psql
    title: "PostgreSQL 16 Documentation: psql"
    url: https://www.postgresql.org/docs/16/app-psql.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "Variables"
    kind: official-docs
    anchors:
      - quote: "When on (the default), each SQL command is automatically committed upon successful completion."
        supports: "psql AUTOCOMMIT is on by default"
  - id: pg-errcodes
    title: "PostgreSQL 16 Documentation: Appendix A. PostgreSQL Error Codes"
    url: https://www.postgresql.org/docs/16/errcodes-appendix.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "Table A.1. PostgreSQL Error Codes"
    kind: official-docs
    anchors:
      - quote: "40001 serialization_failure"
        supports: "40001 is serialization_failure"
      - quote: "40P01 deadlock_detected"
        supports: "40P01 is deadlock_detected"
  - id: pg-set-constraints
    title: "PostgreSQL 16 Documentation: SET CONSTRAINTS"
    url: https://www.postgresql.org/docs/16/sql-set-constraints.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "SET CONSTRAINTS"
    kind: official-docs
    anchors:
      - quote: "IMMEDIATE constraints are checked at the end of each statement. DEFERRED constraints are not checked until transaction commit."
        supports: "Constraints are checked per statement or at commit if deferred"
  - id: pg-constraints
    title: "PostgreSQL 16 Documentation: 5.4. Constraints"
    url: https://www.postgresql.org/docs/16/ddl-constraints.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "5.4. Constraints"
    kind: official-docs
    anchors:
      - quote: "If a user attempts to store data in a column that would violate a constraint, an error is raised."
        supports: "The server rejects writes that violate declared constraints"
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
  - id: pg-monitoring
    title: "PostgreSQL 16 Documentation: 28.2. The Cumulative Statistics System"
    url: https://www.postgresql.org/docs/16/monitoring-stats.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "28.2.3. pg_stat_activity"
    kind: official-docs
    anchors:
      - quote: "The backend is in a transaction, but is not currently executing a query."
        supports: "idle in transaction"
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
---

## Why it matters

Half-applied changes, "current transaction is aborted" errors, rows that stay locked for minutes, and tables that will not shrink all come from one place: how an application uses transactions. PostgreSQL gives you atomic, durable, isolated commits, but only for the work you put inside one transaction, and only if you keep it short and handle its failures. This topic is PostgreSQL 16.

## The 80/20

- **A transaction is all-or-nothing.** Its steps either all take effect or none do, and other transactions cannot see the intermediate state [@pg-tx-tutorial]. Without `BEGIN`, every statement is its own transaction [@pg-begin]: two related `UPDATE`s sent separately are not atomic.
- **An error aborts the whole transaction.** After one failed statement nothing else works until you `ROLLBACK`, or `ROLLBACK TO` a savepoint [@pg-tx-tutorial].
- **`COMMIT` means visible and durable.** Changes become visible to others and are guaranteed to survive a crash [@pg-commit], unless you turned that guarantee off with `synchronous_commit` [@pg-async-commit].
- **Consistency is your constraints.** The server enforces the constraints you declare and rejects violating writes [@pg-constraints]. An invariant you did not declare is not protected.
- **The default isolation level is Read Committed** [@pg-iso]: each query sees what was committed before it began. Concurrency details belong to [MVCC and isolation](topic:mvcc-and-isolation).
- **A transaction left open is a production problem.** It holds its locks until it ends [@pg-explicit-locking] and keeps vacuum from removing dead rows [@pg-runtime-client]. Keep transactions short and set a timeout.

Defer: Serializable, two-phase commit, how rows are versioned.

## How it works

### Autocommit and transaction blocks

Without `BEGIN`, PostgreSQL runs each statement in its own transaction and commits it when it succeeds [@pg-begin]. `BEGIN ... COMMIT` groups statements so they succeed or fail together; `ROLLBACK` discards them [@pg-tx-tutorial]. A transaction block is also faster than many single statements, because starting and committing a transaction costs CPU and disk activity [@pg-begin].

Client libraries often hide this. Some issue `BEGIN` and `COMMIT` for you [@pg-tx-tutorial], and `psql` has an `AUTOCOMMIT` variable that is on by default [@pg-psql]. Find out what your driver does before you assume two statements are atomic.

### An error aborts the whole transaction

Inside a block, one failing statement puts the transaction into an aborted state. Every later statement fails with `current transaction is aborted, commands ignored until end of transaction block` (captured in lab step 2). The only way to regain control is `ROLLBACK TO` a savepoint, or rolling back completely and starting again [@pg-tx-tutorial]. This surprises people who catch a constraint error in application code and carry on with the same connection.

### Savepoints

A savepoint marks a point inside a transaction to which you can return [@pg-savepoint]. After `ROLLBACK TO`, changes made since the savepoint are discarded and earlier changes are kept; the savepoint stays defined, so you can roll back to it again [@pg-tx-tutorial]. Rolling back to a savepoint destroys every savepoint created after it [@pg-rollback-to]. `RELEASE SAVEPOINT` forgets a savepoint you no longer need and lets the system free resources [@pg-tx-tutorial]. Savepoints exist only inside a transaction block [@pg-savepoint].

Use them when you expect a statement to fail and want to carry on, for example inserting many rows and skipping the ones that violate a constraint.

### The four properties, as PostgreSQL delivers them

| Property | What PostgreSQL does | What you still do |
|---|---|---|
| Atomicity | All steps happen or none do [@pg-tx-tutorial] | Put the whole unit of work in one transaction |
| Consistency | Rejects writes that violate declared constraints [@pg-constraints]; checks them at the end of each statement, or at commit if the constraint is deferred [@pg-set-constraints] | Declare the invariants as constraints |
| Isolation | Default Read Committed; Read Uncommitted behaves like Read Committed [@pg-iso] | Choose a level on purpose; retry on serialization failures and deadlocks |
| Durability | Logs the changes to permanent storage before reporting the transaction complete [@pg-tx-tutorial] | Do not weaken it for data you cannot afford to lose |

"Consistency" is the one that misleads. The database cannot know your business rules, only the constraints you wrote.

### Transactional DDL

In PostgreSQL, schema changes can be rolled back too. Wrapping a migration in a transaction makes it apply atomically or not at all [@pg-ddl-wiki]. Lab step 4 shows a `CREATE TABLE` disappearing on `ROLLBACK`. Prefer one transaction per migration.

### Durability and `synchronous_commit`

By default a commit waits until its WAL records are flushed to permanent storage [@pg-async-commit]. Setting `synchronous_commit = off` returns success earlier: throughput rises, but a crash can lose the most recent transactions [@pg-async-commit]. The loss is bounded, up to three times `wal_writer_delay` [@pg-async-commit], and it is loss, not corruption: the database recovers to a consistent state without those transactions [@pg-async-commit]. You can choose per transaction [@pg-async-commit]. Never use it for anything a client has been told is saved and will act on.

### What the application must still do

- **Retry whole transactions.** Serializable transactions can fail with `40001 serialization_failure`, and the server can abort one of two deadlocked transactions with `40P01 deadlock_detected` [@pg-errcodes]. Applications must not depend on results read in a transaction that aborted; they should retry the transaction until it succeeds [@pg-iso]. Retry the whole block, not the failing statement.
- **Keep non-database effects out.** An email or HTTP call made inside a transaction is not undone by `ROLLBACK`, and the transaction stays open while it waits.
- **Bound how long a transaction can sit idle.** `idle_in_transaction_session_timeout` terminates a session that stays idle inside an open transaction too long [@pg-runtime-client]. The default, zero, disables it [@pg-runtime-client].

## Practical examples

A transfer, atomic and constrained:

```sql
BEGIN;
UPDATE accounts SET balance = balance - 200 WHERE id = 1;
UPDATE accounts SET balance = balance + 200 WHERE id = 2;
COMMIT;
```

If the first `UPDATE` violates `CHECK (balance >= 0)`, the block is aborted and `COMMIT` ends it as a rollback; nothing is changed (lab step 2).

Skip bad rows with a savepoint per row:

```sql
BEGIN;
SAVEPOINT row1;
INSERT INTO accounts VALUES (3, 'cy', -5);   -- fails
ROLLBACK TO row1;
SAVEPOINT row2;
INSERT INTO accounts VALUES (4, 'di', 70);   -- succeeds
RELEASE SAVEPOINT row2;
COMMIT;
```

Guard sessions per role, not globally, because a pooler may not react well to a connection closing unexpectedly [@pg-runtime-client]:

```sql
ALTER ROLE app_web SET idle_in_transaction_session_timeout = '60s';
```

Give a statement up if it waits for a lock too long [@pg-runtime-client]:

```sql
SET lock_timeout = '2s';
```

Find transactions that have been open longest:

```sql
SELECT pid, state, now() - xact_start AS xact_age, left(query, 60) AS last_query
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_start;
```

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| `current transaction is aborted, commands ignored until end of transaction block` | An earlier statement in the same block failed [@pg-tx-tutorial] | Find the first `ERROR` in the client or server log; `ROLLBACK` or `ROLLBACK TO` a savepoint |
| Only part of a multi-step change is saved | Autocommit: each statement was its own transaction [@pg-begin] | Check whether the driver sent `BEGIN`; look at the statement log |
| Writers wait on a row while its holder does nothing | Holder is `idle in transaction` and keeps its locks [@pg-monitoring] [@pg-explicit-locking] | The long-transaction query above |
| Table keeps growing though autovacuum runs | An old open transaction stops vacuum removing recently dead rows [@pg-runtime-client] | Oldest `xact_start` in `pg_stat_activity` |
| "Committed" rows missing after a crash | `synchronous_commit = off` allowed the last transactions to be lost [@pg-async-commit] | `SHOW synchronous_commit;`, per role and per database too |
| Occasional `40001` or `40P01` errors | Concurrent transactions conflicted or deadlocked [@pg-errcodes] | The `SQLSTATE` in the client error; add whole-transaction retry |
| Sessions vanish with "terminating connection due to idle-in-transaction timeout" | The timeout is enabled and a transaction idled too long [@pg-runtime-client] | Application code path that holds a transaction across slow work |

## Trade-offs

- **Big transaction or many small ones?** One transaction is atomic and cheaper than many commits [@pg-begin], but holds its locks until the end [@pg-explicit-locking]. Make the transaction as large as the invariant requires and no larger.
- **Savepoints or whole-transaction retry?** A savepoint lets you continue after an expected failure; it adds complexity and bookkeeping. If the failure should abort the unit of work, roll back and retry the whole thing.
- **`synchronous_commit` on or off?** Off is faster for small transactions [@pg-async-commit]. Keep it on for payments and anything acted on externally; consider off for event logs, where losing the last moments is acceptable [@pg-async-commit].
- **Idle-in-transaction timeout globally or per role?** Global protects everyone but can break pooler layers [@pg-runtime-client]. Per role lets you start with the application roles that cause the problem.

## Troubleshooting

When writes hang or a table will not stop growing:

1. Run the long-transaction query. Which `pid` has the oldest `xact_start`, and what state is it in?
2. If it is `idle in transaction`, find its `application_name` and the code path that holds a transaction across slow work. Fix there.
3. If statements fail with "current transaction is aborted", look at the first error before it; the later ones are noise.
4. If clients see `40001` or `40P01`, check that the application retries the whole transaction.
5. After a crash with missing rows, check `synchronous_commit` for the role and database that wrote them.

## Related topics

- [SQL and the relational model](topic:sql-and-relational-model): the constraints that carry "consistency".
- [How a PostgreSQL server is organised](topic:postgres-architecture): `pg_stat_activity` and the WAL behind a commit.
- [MVCC and isolation](topic:mvcc-and-isolation): what each isolation level lets concurrent transactions see.
- [Locks and deadlocks](topic:locks-and-deadlocks): what a transaction holds and what blocks on it.
- Defer: [vacuum](topic:vacuum-and-bloat) explains why open transactions cause bloat.
