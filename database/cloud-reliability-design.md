# 8.10.4 — Cloud Reliability (candidate only)
The existing 8.10.3 frontend is deliberately unchanged pending UI approval. The candidate migration is tested only on isolated infrastructure.
- Server status returns own bytes, revision and confirmed last-write timestamp, coarse global quota bands, and deletion state, without sending the payload.
- Independent deletion requires a recent session (five minutes) and matching revision. A minimal account-owned marker prevents stale clients, including 8.10.3, from restoring deleted backups. Reactivation requires a separate explicit operation and full validated snapshot, using a monotonic revision. The marker is removed on account deletion.
- Existing rank archive visibility policy is unchanged semantically; auth.uid is initialized once per query.
- Local client follow-up: show durable server confirmation, distinguish offline/rate/auth/conflict/quota errors, compare both snapshots before choosing, export before replacement, fresh sign-in and explicit delete confirmation, check tombstone before prompting enrollment, suppress auto-uploads after deletion, preserve local data and photos. Add browser and real API regression tests.
- No production migration, no paid resources, no personal data in tests. No automatic release.
