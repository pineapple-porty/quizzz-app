---
name: GitHub branch publishing
description: Publishing branches through Replit's GitHub connection when Git transport authentication is unavailable.
---

When GitHub writes are made through the Replit connector API instead of Git transport, the remote branch can point to an API-created commit object that is not present in the local `.git` object database, even when its tree matches the local branch.

**Why:** In this workspace, `git push` failed authentication. The authenticated GitHub connection could create the branch and commit, but the resulting remote commit SHA could not be used with local `git update-ref` because the object had not been fetched locally.

**How to apply:** Verify the remote base branch and target branch before writing. After creating a remote branch through the API, verify its tree and leave local refs alone unless the commit object is available locally (for example, through a successful Git fetch).
