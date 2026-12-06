---
domain: databases
topic: postgres-architecture
type: guide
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
        supports: "Every client connection gets its own backend process on the server"
      - quote: "Whenever it detects a request for a connection, it spawns a new backend process."
        supports: "The postmaster spawns a new backend process for each new connection"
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
        supports: "max_connections defaults to typically 100"
      - quote: "This parameter can only be set at server start."
        supports: "max_connections can only be changed with a server restart"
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
        supports: "shared_buffers defaults to typically 128MB"
      - quote: "The default value is four megabytes ( 4MB )."
        supports: "work_mem defaults to 4MB"
      - quote: "Therefore, the total memory used could be many times the value of work_mem"
        supports: "work_mem is per sort or hash operation, so total memory can be many times work_mem across operations and sessions"
  - id: pg-storage-layout
    title: "PostgreSQL 16 Documentation: 73.1. Database File Layout"
    url: https://www.postgresql.org/docs/16/storage-file-layout.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "73.1. Database File Layout"
    kind: official-docs
    anchors:
      - quote: "For each database in the cluster there is a subdirectory within PGDATA /base , named after the database's OID in pg_database ."
        supports: "Each database has a subdirectory under base/ named after its OID"
      - quote: "When a table or index exceeds 1 GB, it is divided into gigabyte-sized segments ."
        supports: "A table or index file is split into 1 GB segment files"
  - id: pg-wal-intro
    title: "PostgreSQL 16 Documentation: 30.3. Write-Ahead Logging (WAL)"
    url: https://www.postgresql.org/docs/16/wal-intro.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "30.3. Write-Ahead Logging (WAL)"
    kind: official-docs
    anchors:
      - quote: "changes to data files (where tables and indexes reside) must be written only after those changes have been logged"
        supports: "Changes are written to the WAL first, data files later"
      - quote: "WAL also makes it possible to support on-line backup and point-in-time recovery"
        supports: "WAL is also the basis of online backup and point-in-time recovery"
  - id: pg-ddl-schemas
    title: "PostgreSQL 16 Documentation: 5.9. Schemas"
    url: https://www.postgresql.org/docs/16/ddl-schemas.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "5.9. Schemas"
    kind: official-docs
    anchors:
      - quote: "A client connection to the server can only access data in a single database, the one specified in the connection request."
        supports: "A connection can only access data in the single database it connected to"
      - quote: "By default such tables (and other objects) are automatically put into a schema named"
        supports: "Tables created without a schema name go into the public schema by default"
  - id: pg-monitoring
    title: "PostgreSQL 16 Documentation: 28.2. The Cumulative Statistics System"
    url: https://www.postgresql.org/docs/16/monitoring-stats.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "28.2.3. pg_stat_activity"
    kind: official-docs
    anchors:
      - quote: "The pg_stat_activity view will have one row per server process"
        supports: "pg_stat_activity has one row per server process"
      - quote: "The backend is in a transaction, but is not currently executing a query."
        supports: "idle in transaction: the backend is in a transaction but not executing a query"
  - id: pg-explicit-locking
    title: "PostgreSQL 16 Documentation: 13.3. Explicit Locking"
    url: https://www.postgresql.org/docs/16/explicit-locking.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "13.3. Explicit Locking"
    kind: official-docs
    anchors:
      - quote: "Once acquired, a lock is normally held until the end of the transaction."
        supports: "A session idle in transaction still holds its locks until the transaction ends"
---

## Why it matters

Most PostgreSQL problems a developer meets in production are about the server, not SQL: "too many clients already", memory blowing up under load, a session that holds locks while doing nothing, a table that should be in another database. Each follows from three facts about how the server is built: one process per connection, a shared memory cache plus per-operation memory, and a write-ahead log in front of the data files. This topic is PostgreSQL 16; settings and defaults are quoted from its manual.

## The 80/20

- **One connection is one operating-system process.** The server spawns a backend for each connection [@pg-connect-estab], and `max_connections` caps them, typically at 100 [@pg-runtime-conn]. Connections are expensive; pool them.
- **Memory has two kinds.** `shared_buffers` is one cache shared by all sessions (typically 128MB by default); `work_mem` (4MB default) is per sort or hash operation, so total use can be many times that [@pg-runtime-resource].
- **The WAL comes first.** A change is logged before the data file is written [@pg-wal-intro]; that is what makes a commit survive a crash.
- **`pg_stat_activity` is your window into the server.** One row per process, with its state and current query [@pg-monitoring]. A row that stays `idle in transaction` is a bug.
- **Cluster, database, schema, table.** A connection sees exactly one database [@pg-ddl-schemas]; use schemas, not databases, to group tables you need to join.

Defer: shared memory internals, background worker tuning, file formats.

## How it works

### Processes

```
client ──connect──► postmaster ──spawns──► backend (one per connection)
                        │
                        ├─ checkpointer       writes dirty pages, ends checkpoints
                        ├─ background writer  writes dirty pages ahead of need
                        ├─ walwriter          flushes WAL
                        └─ autovacuum launcher starts vacuum workers
```

The supervisor process (postmaster) listens for connections and spawns a new backend process for each one [@pg-connect-estab]; from then on the client talks only to its backend. The other processes in the diagram are the ones you will see in `ps` and in `pg_stat_activity` (lab step 2); their jobs belong to later topics.

Consequences of process-per-connection:

- Opening a connection costs a process start and authentication, so applications keep connections open in a pool.
- `max_connections` is a hard cap, set only at server start [@pg-runtime-conn]. When it is reached, new clients are refused.

### Memory

| Setting | Scope | Default (PostgreSQL 16) | What it is for |
|---|---|---|---|
| `shared_buffers` | Shared by all backends | Typically 128MB [@pg-runtime-resource] | Cache of table and index pages |
| `work_mem` | Per sort or hash operation | 4MB [@pg-runtime-resource] | Sorting, hash joins, hash aggregates before spilling to temporary files |

`work_mem` is the trap. One complex query can run several sorts and hashes at once, and many sessions can do so at the same time, so total memory can be many times the setting [@pg-runtime-resource]. Raising it globally to fix one slow report can make the server run out of memory under load. Raise it per session or per role instead (`SET work_mem = '64MB'` inside the report's transaction).

### Write-ahead log

A commit does not write table files. The change is described in the WAL, and data files may be written only after that record is flushed to permanent storage [@pg-wal-intro]. Background processes write the changed pages later. After a crash, the server replays the WAL. This is why a committed transaction survives a power cut, and WAL is also what makes online backup and point-in-time recovery possible [@pg-wal-intro] (later topics).

### Clusters, databases, schemas

One server instance manages one **cluster**: a data directory with several databases. On disk each database is a subdirectory of `base/` named after its OID, and each table or index is a file split into 1 GB segments [@pg-storage-layout]. A connection names one database and can only access data in that database [@pg-ddl-schemas]; you cannot join across databases with plain SQL. Inside a database, **schemas** are namespaces; tables created without a schema name go into `public` [@pg-ddl-schemas]. Group by schema when the data must be joined; separate databases only when it never will be.

### Seeing what the server is doing

`pg_stat_activity` has one row per server process [@pg-monitoring]. The `state` column is the one to read:

| state | Meaning | Worry when |
|---|---|---|
| `active` | Running a query | It stays active for longer than the query should take |
| `idle` | Connected, no transaction | Thousands of them: oversized pools |
| `idle in transaction` | Inside a transaction but not executing a query [@pg-monitoring] | Ever for long: it holds its locks until the transaction ends [@pg-explicit-locking] while doing nothing |

## Practical examples

Settings and where they come from:

```sql
SHOW max_connections;
SELECT name, setting, unit, source FROM pg_settings
WHERE name IN ('max_connections', 'shared_buffers', 'work_mem');
```

Long-open transactions, oldest first:

```sql
SELECT pid, state, now() - xact_start AS xact_age, left(query, 60) AS last_query
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_start;
```

Connections per application, to find the pool that eats the budget (`application_name` is set by the client):

```sql
SELECT application_name, state, count(*) FROM pg_stat_activity
WHERE backend_type = 'client backend'
GROUP BY 1, 2 ORDER BY 3 DESC;
```

## Lab

About 20 minutes. Use the `pg-lab` container from [the previous lab](topic:sql-and-relational-model), or start one:

```bash
docker run --name pg-lab -e POSTGRES_PASSWORD=lab -d postgres:16
```

The output below was captured with `psql` on PostgreSQL 16.15 from the Ubuntu package, not from the Docker image; process IDs, paths and OIDs will differ on your machine.

**1. Defaults.** In `docker exec -it pg-lab psql -U postgres`:

```text
postgres=# SHOW max_connections;
 max_connections
-----------------
 100
postgres=# SHOW shared_buffers;
 shared_buffers
----------------
 128MB
postgres=# SHOW work_mem;
 work_mem
----------
 4MB
```

**2. Processes.** In a second terminal run `docker top pg-lab`, which lists the container's processes with a different column layout. The capture below used `ps -o pid,ppid,cmd -u postgres` with one client connected; look for the same names in the `CMD` column:

```text
  PID  PPID CMD
  492     1 /usr/lib/postgresql/16/bin/postgres -D /var/tmp/pgdata -k /tmp -p 5433
  493   492 postgres: checkpointer
  494   492 postgres: background writer
  496   492 postgres: walwriter
  497   492 postgres: autovacuum launcher
  498   492 postgres: logical replication launcher
 1347   492 postgres: postgres lab1 [local] SELECT
```

Open another `psql` and run it again: one more child process appears.

**3. Where a table lives on disk.**

```text
postgres=# SELECT pg_relation_filepath('orders');
 pg_relation_filepath
----------------------
 base/16384/16401
postgres=# SELECT oid, datname FROM pg_database ORDER BY oid;
  oid  |  datname
-------+-----------
     1 | template1
     4 | template0
     5 | postgres
 16384 | lab1
```

`16384` is the database's OID, the directory under `base/`. `SHOW data_directory;` gives the path to prepend; then `docker exec pg-lab ls -l <data_directory>/base/<oid>/<file>` shows the file.

**4. The connection limit.** Not on a shared server: this was captured on a throwaway server started with `max_connections=4` and `superuser_reserved_connections=0`, with four sessions busy:

```text
psql: error: connection to server on socket "/tmp/.s.PGSQL.5433" failed: FATAL:  sorry, too many clients already
```

**5. A session that holds a transaction open.** In terminal A: `BEGIN; SELECT count(*) FROM orders;` and do not commit. In terminal B:

```text
postgres=# SELECT pid, state, now() - xact_start AS xact_age, left(query, 30) AS last_query
           FROM pg_stat_activity
           WHERE backend_type = 'client backend' AND pid <> pg_backend_pid();
 pid  |        state        |    xact_age     |           last_query
------+---------------------+-----------------+--------------------------------
 1362 | idle in transaction | 00:00:02.002504 | SELECT count(*) FROM orders;
```

Watch `xact_age` grow while A does nothing. `COMMIT` in A and the row becomes `idle`. Clean up with `docker rm -f pg-lab` when you are done with both labs.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| `FATAL: sorry, too many clients already` | Connections reached `max_connections` [@pg-runtime-conn] | Count rows in `pg_stat_activity` by `application_name` and `state` |
| Out-of-memory kill under load after raising `work_mem` | Many sessions each running several sort or hash operations [@pg-runtime-resource] | Compare `work_mem` times active queries with RAM; check temp-file and memory metrics |
| Locks pile up behind a session that is doing nothing | Session `idle in transaction` still holding its locks [@pg-monitoring] [@pg-explicit-locking] | `xact_age` in the long-transaction query |
| "relation does not exist" for a table you can see in another tool | Connected to a different database or schema [@pg-ddl-schemas] | `SELECT current_database(), current_schema();` |
| Config change has no effect | Setting needs a restart, for example `max_connections` [@pg-runtime-conn] | `SELECT name, pending_restart FROM pg_settings WHERE pending_restart;` |

## Trade-offs

- **More connections or a pooler?** Raising `max_connections` adds processes and memory and needs a restart. A pool in the application or a pooler in front of the server lets many clients share fewer backends; see [connections and pooling](topic:connections-and-pooling).
- **Global `work_mem` or per query?** Global is simple but multiplies across every operation on the server. Per session or per role limits the blast radius to the workload that needs it.
- **Several databases or several schemas?** Databases isolate completely, including from joins. Schemas keep data joinable and share one connection pool.

## Troubleshooting

When the database "is slow" or "refuses connections":

1. `SELECT state, count(*) FROM pg_stat_activity GROUP BY 1;` Are you near `max_connections`?
2. Run the long-open-transaction query. Anything `idle in transaction` for minutes is the first suspect for lock waits.
3. Look at the `active` rows and their `query`: is one statement running far longer than it should? That is a query problem; see [reading EXPLAIN](topic:explain-and-query-plans).
4. Check the server log for `FATAL` and out-of-memory messages before changing settings.

## Related topics

- [SQL and the relational model](topic:sql-and-relational-model): the tables this server stores.
- [Transactions and ACID](topic:transactions-and-acid): what an open transaction holds.
- [Connections and pooling](topic:connections-and-pooling): sizing pools against `max_connections`.
- [The write-ahead log](topic:wal-and-durability): commits, checkpoints and crash recovery in depth.
- Defer: [vacuum](topic:vacuum-and-bloat) explains why long transactions also cause table growth.
