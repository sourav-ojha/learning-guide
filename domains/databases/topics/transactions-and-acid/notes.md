---
domain: databases
topic: transactions-and-acid
type: notes
title: "Transactions and ACID in PostgreSQL"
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

## Core ideas

- A transaction bundles steps into one all-or-nothing unit [@pg-tx-tutorial]; without `BEGIN`, each statement is its own transaction [@pg-begin].
- An error inside a block aborts it; only `ROLLBACK` or `ROLLBACK TO` a savepoint gets you out [@pg-tx-tutorial].
- `COMMIT` makes changes visible and durable [@pg-commit], unless `synchronous_commit` is off [@pg-async-commit].
- "Consistency" means the constraints you declared [@pg-constraints]. Nothing else is checked.
- Open transactions hold locks [@pg-explicit-locking] and block vacuum [@pg-runtime-client]: keep them short.

## Key mechanisms

- **Autocommit**: no `BEGIN` means one transaction per statement [@pg-begin].
- **Aborted state**: after an error, every statement is rejected until the block ends [@pg-tx-tutorial].
- **Savepoint**: a mark inside a transaction; `ROLLBACK TO` discards later work and keeps earlier work [@pg-tx-tutorial]. It destroys savepoints created after it [@pg-rollback-to].
- **Constraint timing**: checked at the end of each statement, or at commit if deferred [@pg-set-constraints].
- **Commit path**: the server waits for the WAL flush before reporting success, unless `synchronous_commit` is off [@pg-async-commit].
- **Transactional DDL**: schema changes roll back too [@pg-ddl-wiki].

## Facts worth remembering

| Fact | Detail (PostgreSQL 16) |
|---|---|
| Default isolation level | Read Committed [@pg-iso] |
| Read Uncommitted | Behaves like Read Committed [@pg-iso] |
| Autocommit | Each statement is its own transaction [@pg-begin]; in `psql` the `AUTOCOMMIT` variable is on by default [@pg-psql] |
| After an error in a block | Aborted until `ROLLBACK` or `ROLLBACK TO` [@pg-tx-tutorial] |
| `synchronous_commit` off | May lose the last transactions, up to three times `wal_writer_delay`; no corruption [@pg-async-commit] |
| `idle_in_transaction_session_timeout` | Default 0: disabled [@pg-runtime-client] |
| Retry on | `40001` serialization_failure and `40P01` deadlock_detected [@pg-errcodes] |
| Schema changes | Transactional; apply atomically or not at all [@pg-ddl-wiki] |

## Common misconceptions

- **"Two statements in my code are atomic."** Only if they are in one transaction; otherwise each commits alone [@pg-begin]. Your driver may or may not open one for you [@pg-tx-tutorial].
- **"I can catch the error and carry on."** The transaction is aborted; later statements fail until you roll back [@pg-tx-tutorial].
- **"The database guarantees consistency."** It guarantees the constraints you declared [@pg-constraints], no more.
- **"Faster commit with async means corruption risk."** It risks losing recent transactions, not corrupting data [@pg-async-commit].
- **"An idle connection is harmless."** Idle inside a transaction, it holds locks and blocks vacuum [@pg-explicit-locking] [@pg-runtime-client].

## Practical implications

- Put every multi-statement business operation in one `BEGIN ... COMMIT`.
- Never hold a transaction open across an HTTP call or user input.
- Use a savepoint when you expect a statement to fail and want to continue; otherwise roll back and retry the whole block.
- Retry whole transactions on `40001` and `40P01`.
- Set `idle_in_transaction_session_timeout` on application roles; test with your pooler first [@pg-runtime-client].
- Keep `synchronous_commit` on for data a client has been told is saved.
- Run each migration in one transaction.

## Terminology

| Term | Meaning |
|---|---|
| Transaction | A group of statements that succeed or fail together |
| Autocommit | Each statement committed on its own |
| Savepoint | A named point inside a transaction to roll back to |
| Aborted transaction | A block after an error; rejects statements until it ends |
| Deferred constraint | A constraint checked at commit rather than per statement |
| Async commit | Reporting success before the WAL flush |
