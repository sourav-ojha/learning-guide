---
domain: databases
topic: postgres-architecture
type: notes
title: How a PostgreSQL server is organised
updated: 2026-12-06
references:
  - id: pg-connect-estab
    title: "PostgreSQL 16 Documentation: 52.2. How Connections Are Established"
    url: https://www.postgresql.org/docs/16/connect-estab.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "52.2. How Connections Are Established"
    kind: official-docs
    anchors:
      - quote: "every client process connects to exactly one backend process"
        supports: "One backend process per client connection"
  - id: pg-runtime-conn
    title: "PostgreSQL 16 Documentation: 20.3. Connections and Authentication"
    url: https://www.postgresql.org/docs/16/runtime-config-connection.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "20.3.1. Connection Settings"
    kind: official-docs
    volatility: slow
    anchors:
      - quote: "The default is typically 100 connections, but might be less if your kernel settings will not support it"
        supports: "max_connections default typically 100"
      - quote: "This parameter can only be set at server start."
        supports: "max_connections changes need a restart"
  - id: pg-runtime-resource
    title: "PostgreSQL 16 Documentation: 20.4. Resource Consumption"
    url: https://www.postgresql.org/docs/16/runtime-config-resource.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "20.4.1. Memory"
    kind: official-docs
    volatility: slow
    anchors:
      - quote: "The default is typically 128 megabytes ( 128MB ), but might be less if your kernel settings will not support it"
        supports: "shared_buffers default typically 128MB"
      - quote: "The default value is four megabytes ( 4MB )."
        supports: "work_mem default 4MB"
      - quote: "Therefore, the total memory used could be many times the value of work_mem"
        supports: "work_mem is per sort or hash operation; total use can be many times work_mem"
  - id: pg-wal-intro
    title: "PostgreSQL 16 Documentation: 30.3. Write-Ahead Logging (WAL)"
    url: https://www.postgresql.org/docs/16/wal-intro.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "30.3. Write-Ahead Logging (WAL)"
    kind: official-docs
    anchors:
      - quote: "changes to data files (where tables and indexes reside) must be written only after those changes have been logged"
        supports: "WAL record first, data file later"
  - id: pg-ddl-schemas
    title: "PostgreSQL 16 Documentation: 5.9. Schemas"
    url: https://www.postgresql.org/docs/16/ddl-schemas.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "5.9. Schemas"
    kind: official-docs
    anchors:
      - quote: "A client connection to the server can only access data in a single database, the one specified in the connection request."
        supports: "A connection can only access data in one database; no joins across databases"
  - id: pg-monitoring
    title: "PostgreSQL 16 Documentation: 28.2. The Cumulative Statistics System"
    url: https://www.postgresql.org/docs/16/monitoring-stats.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "28.2.3. pg_stat_activity"
    kind: official-docs
    anchors:
      - quote: "The backend is in a transaction, but is not currently executing a query."
        supports: "idle in transaction: in a transaction but not executing a query"
---

## Core ideas

- One client connection is one server process; connections are expensive and capped.
- Memory: one shared page cache plus per-operation working memory that multiplies under load.
- Every change goes to the write-ahead log before the data files; that is how commits survive crashes.
- `pg_stat_activity` shows every process, its state and its query.

## Key mechanisms

- **postmaster** accepts connections and spawns one backend per client [@pg-connect-estab]. Background processes: checkpointer, background writer, walwriter, autovacuum launcher.
- **Memory**: `shared_buffers` caches pages for everyone; `work_mem` is per sort or hash operation, so total use can be many times it [@pg-runtime-resource].
- **WAL**: a change is logged before data files are written [@pg-wal-intro]; crash recovery replays it.
- **Layout**: cluster, database, schema, table. A connection reaches one database only [@pg-ddl-schemas].

## Facts worth remembering

| Setting (PostgreSQL 16) | Default | Note |
|---|---|---|
| `max_connections` | Typically 100 [@pg-runtime-conn] | Restart to change [@pg-runtime-conn] |
| `shared_buffers` | Typically 128MB [@pg-runtime-resource] | Shared page cache |
| `work_mem` | 4MB [@pg-runtime-resource] | Per sort or hash operation |

## Common misconceptions

- **"`work_mem` is the memory a query may use."** It is per operation, and many run at once [@pg-runtime-resource].
- **"An idle connection costs nothing."** It is still a process counted against `max_connections` [@pg-connect-estab] [@pg-runtime-conn].
- **"Separate databases are like schemas."** A connection cannot read another database's tables [@pg-ddl-schemas].
- **"`idle` and `idle in transaction` are the same."** The second is inside an open transaction [@pg-monitoring].

## Practical implications

- Always use a connection pool; size it against `max_connections` across all instances.
- Raise `work_mem` per session or role, not globally.
- Alert on transactions open for minutes (`now() - xact_start`).
- Use schemas to group data that must be joined.

## Terminology

| Term | Meaning |
|---|---|
| Cluster | One server's data directory with all its databases |
| Backend | The server process that serves one connection |
| postmaster | The supervisor process that accepts connections |
| WAL | Write-ahead log: change records written before data files |
| Schema | Namespace for tables inside a database |
