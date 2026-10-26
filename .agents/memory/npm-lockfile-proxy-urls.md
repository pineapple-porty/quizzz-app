---
name: npm lockfile proxy URLs
description: Replit package installation may rewrite package-lock download URLs to an environment-only proxy.
---

When package installation updates `package-lock.json`, check whether unrelated `resolved` URLs have been rewritten to an environment-specific package proxy. Restore canonical public registry URLs for those entries before finishing, while retaining intended version and integrity changes.

**Why:** The package installation helper rewrote many unchanged lockfile URLs to an internal proxy, creating broad unrelated diffs and potentially making the lockfile less portable.

**How to apply:** After a dependency update, inspect `git diff` for `resolved` URL changes. Keep intended package updates, but remove incidental environment-only URL rewrites.
