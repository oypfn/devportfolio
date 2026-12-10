# Pagination Drift Lab

A small, dependency-free demo that compares offset pagination with a composite cursor when a live list changes between page requests.

## Run it

With Node.js 20+:

    node demo.mjs
    node demo.mjs delete
    node demo.mjs --json

To try the visual demo, serve this directory (no package install):

    python3 -m http.server 4181

Open http://localhost:4181 and choose **Insert ticket**, **Delete ticket**, or **No change**.

## What to look for

Every scenario starts with tickets **#106, #105, #104** on page 1. Tickets #104 and #103 share a creation-time key, so the ID resolves their order.

| Change before page 2 | Offset page 2 | Composite-cursor page 2 |
| --- | --- | --- |
| Insert newer #107 | #104, #103, #102 (repeat #104; #101 reaches page 3) | #103, #102, #101 |
| Delete seen #105 | #102, #101 (skip #103) | #103, #102, #101 |
| No change | #103, #102, #101 | #103, #102, #101 |

Both paths use the same second-request dataset. The offset skips a fixed number of rows; the cursor continues below the last returned (created, id) pair. Think of the following SQL condition as a conceptual translation of the JavaScript comparator, for a descending immutable event key:

    WHERE created < :marker_created
       OR (created = :marker_created AND id < :marker_id)
    ORDER BY created DESC, id DESC
    LIMIT :page_size

This demonstrates a stable boundary, not a consistent snapshot. Newer inserts before the cursor do not appear in the rest of the traversal; rows deleted behind it are gone; and updating the sort key can change what a live traversal sees. The project does not implement a database query, API, cursor serialization, or performance benchmark.

## Verify

    node --test tests/*.test.mjs

The cases cover insert/delete/steady, timestamp ties, a deleted anchor, live records on either side of the cursor, invalid inputs, the actual CLI entry point, and the web control behavior with a local DOM adapter.
