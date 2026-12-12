# Prepublication recovery reference
- Previous public commit: f5f15c4705caf2eda34b4a98d1a3c0dc3ff80c02 (branch backup/8.10.2-pre-8.10.3).
- Validated candidate: b81b4f8e6f7a864258abdd4a398fd1b6614adb7f.
- Existing schema fingerprints before migration (metadata only): columns 010aacb6afd70c1ba5d00d3cf66a656f; policies cd84f47e37138d6992ee8e4baef1aa77; functions 3a2b2419e58b3a63d440237dc579d5f1; relations 9feb1140f3546890bba91c47f165e4c7.
- The additive migration creates only the private cloud schema and two new public RPC wrappers. No existing table is altered.
- Emergency: use cloud-sync-emergency-disable.sql to revoke the new APIs without removing backups. Restore frontend using a new reviewed commit based on the previous tree and a new PWA cache identifier; do not delete browser data, rewrite main history, or drop cloud tables.
- This is not a full database or local-device backup. No private records or credentials are included.
