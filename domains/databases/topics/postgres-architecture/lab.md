---
domain: databases
topic: postgres-architecture
type: lab
title: "Lab: processes, memory settings and pg_stat_activity"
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
      - quote: "Whenever it detects a request for a connection, it spawns a new backend process."
        supports: "A new psql adds one more child process"
  - id: pg-monitoring
    title: "PostgreSQL 16 Documentation: 28.2. The Cumulative Statistics System"
    url: https://www.postgresql.org/docs/16/monitoring-stats.html
    org: PostgreSQL Global Development Group
    accessed: 2026-12-06
    section: "28.2.3. pg_stat_activity"
    kind: official-docs
    anchors:
      - quote: "The backend is in a transaction, but is not currently executing a query."
        supports: "Terminal A shows as idle in transaction while it does nothing"
---

## Goal

See the server's structure for yourself: its default settings, one process per connection, where a table lives on disk, and a session stuck `idle in transaction`. About 20 minutes.

## Setup

Reuse the `pg-lab` container and the `orders` table from the [previous lab](topic:sql-and-relational-model). If you removed it, start a container and run that lab's setup SQL first:

```bash
docker run --name pg-lab -e POSTGRES_PASSWORD=lab -d postgres:16
docker exec -it pg-lab psql -U postgres
```

You will need two terminals for steps 2 and 4.

> [!NOTE]
> The expected output was captured on PostgreSQL 16.15 from the Ubuntu package, not from the Docker image, in a database named `lab1`. Process IDs, paths, OIDs and the database name will differ on your machine.

## Steps

### 1. Defaults

```sql
SHOW max_connections;
SHOW shared_buffers;
SHOW work_mem;
```

> [!PREDICT]
> Which of these is shared by every session, and which is allowed once per sort or hash operation?

> [!EXPECTED]
> ```text
>  max_connections
> -----------------
>  100
>
>  shared_buffers
> ----------------
>  128MB
>
>  work_mem
> ----------
>  4MB
> ```
> `shared_buffers` is one cache for all sessions. `work_mem` applies per operation, so one query can use it several times.

### 2. One process per connection

In a second terminal:

```bash
docker top pg-lab
```

> [!PREDICT]
> How many processes do you expect, and how many will be added when you open another `psql`?

> [!EXPECTED]
> The capture used `ps -o pid,ppid,cmd -u postgres` with one client connected; `docker top` shows the same names in its `CMD` column with different columns around them.
> ```text
>   PID  PPID CMD
>   492     1 /usr/lib/postgresql/16/bin/postgres -D /var/tmp/pgdata -k /tmp -p 5433
>   493   492 postgres: checkpointer
>   494   492 postgres: background writer
>   496   492 postgres: walwriter
>   497   492 postgres: autovacuum launcher
>   498   492 postgres: logical replication launcher
>  1347   492 postgres: postgres lab1 [local] SELECT
> ```
> The last line is the backend serving your `psql`. Open another `psql` and run `docker top` again: one more child appears [@pg-connect-estab].

### 3. Where a table lives on disk

```sql
SELECT pg_relation_filepath('orders');
SELECT oid, datname FROM pg_database ORDER BY oid;
SHOW data_directory;
```

> [!EXPECTED]
> ```text
>  pg_relation_filepath
> ----------------------
>  base/16384/16401
>
>   oid  |  datname
> -------+-----------
>      1 | template1
>      4 | template0
>      5 | postgres
>  16384 | lab1
> ```
> The middle number is the database's OID, the directory under `base/`. Prepend `data_directory` and list the file: `docker exec pg-lab ls -l <data_directory>/base/<oid>/<file>`.

### 4. A session that holds a transaction open

In terminal A, start a transaction and do not commit:

```sql
BEGIN;
SELECT count(*) FROM orders;
```

In terminal B:

```sql
SELECT pid, state, now() - xact_start AS xact_age, left(query, 30) AS last_query
FROM pg_stat_activity
WHERE backend_type = 'client backend' AND pid <> pg_backend_pid();
```

> [!PREDICT]
> A finished its query. What state will B report for it?

> [!EXPECTED]
> ```text
>  pid  |        state        |    xact_age     |           last_query
> ------+---------------------+-----------------+--------------------------------
>  1362 | idle in transaction | 00:00:02.002504 | SELECT count(*) FROM orders;
> ```
> Run B's query again: `xact_age` keeps growing while A does nothing [@pg-monitoring]. Now `COMMIT;` in A and run it once more: the state becomes `idle`.

> [!WARNING]
> In production, a session left `idle in transaction` keeps its locks until it commits or rolls back. Alert on transactions open for minutes.

### 5. What the connection limit looks like

Watch only, do not run this on a shared server. This was captured on a throwaway server started with `max_connections=4` and `superuser_reserved_connections=0`, with four sessions busy:

```text
psql: error: connection to server on socket "/tmp/.s.PGSQL.5433" failed: FATAL:  sorry, too many clients already
```

## Clean up

Remove the container when you have finished both labs. The data goes with it.

```bash
docker rm -f pg-lab
```
